import json
import math
import os
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image


class TeachableMachineNumpyModel:
    """
    Pure-NumPy inference engine for TensorFlow.js / Google Teachable Machine LayersModels
    (MobileNetV2 backbone + Dense classification head).

    Loads `model.json`, `weights.bin`, and `metadata.json` directly so the FastAPI backend
    runs the exact trained weights without requiring TensorFlow or PyTorch installed.
    """

    def __init__(self, model_dir: str):
        self.model_dir = model_dir
        self.model_json_path = os.path.join(model_dir, "model.json")
        self.metadata_path = os.path.join(model_dir, "metadata.json")
        self.weights_path = os.path.join(model_dir, "weights.bin")

        self.labels: List[str] = []
        self.image_size: int = 224
        self.model_name: str = "tm-my-image-model"
        self.weights: Dict[str, np.ndarray] = {}
        self.bn_params: Dict[str, Tuple[np.ndarray, np.ndarray]] = {}
        self.backbone_layers: List[Dict[str, Any]] = []
        self.backbone_output_node: str = ""
        self.head_layers: List[Dict[str, Any]] = []
        self.loaded: bool = False

        self._load()

    def _load(self) -> None:
        if not (
            os.path.exists(self.model_json_path)
            and os.path.exists(self.metadata_path)
            and os.path.exists(self.weights_path)
        ):
            print(f"[TFJSModel] Missing model files in {self.model_dir}")
            return

        with open(self.metadata_path, "r", encoding="utf-8") as f:
            meta = json.load(f)
        self.labels = meta.get("labels", [])
        self.image_size = int(meta.get("imageSize", 224))
        self.model_name = meta.get("modelName", "tm-my-image-model")

        with open(self.model_json_path, "r", encoding="utf-8") as f:
            model_json = json.load(f)

        # Load raw float32 weights from weights.bin in manifest order
        with open(self.weights_path, "rb") as f:
            raw_bytes = f.read()
        flat_weights = np.frombuffer(raw_bytes, dtype="<f4")

        offset = 0
        for group in model_json.get("weightsManifest", []):
            for spec in group.get("weights", []):
                name = spec["name"]
                shape = tuple(spec["shape"])
                count = int(np.prod(shape))
                arr = flat_weights[offset : offset + count].reshape(shape).copy()
                self.weights[name] = arr
                offset += count

        # Parse Sequential(Sequential(Model, GlobalAveragePooling2D), Sequential(Dense...))
        top_layers = model_json["modelTopology"]["config"]["layers"]
        seq_backbone = top_layers[0]["config"]["layers"]
        functional_model = seq_backbone[0]["config"]
        self.backbone_layers = functional_model["layers"]
        self.backbone_output_node = functional_model["output_layers"][0][0]

        seq_head = top_layers[1]["config"]["layers"]
        self.head_layers = seq_head

        # Pre-compute BatchNormalization scale & offset for fast inference
        for layer in self.backbone_layers:
            if layer["class_name"] == "BatchNormalization":
                cfg = layer["config"]
                lname = cfg["name"]
                eps = float(cfg.get("epsilon", 0.001))
                gamma = self.weights.get(f"{lname}/gamma")
                beta = self.weights.get(f"{lname}/beta")
                mean = self.weights[f"{lname}/moving_mean"]
                var = self.weights[f"{lname}/moving_variance"]

                inv_std = 1.0 / np.sqrt(var + eps)
                scale = gamma * inv_std if gamma is not None else inv_std
                shift = (beta if beta is not None else 0.0) - mean * scale
                self.bn_params[lname] = (scale.astype(np.float32), shift.astype(np.float32))

        self.loaded = True
        print(
            f"[TFJSModel] Loaded '{self.model_name}' ({len(self.labels)} classes, "
            f"{offset:,} parameters) from {self.model_dir}"
        )

    @staticmethod
    def preprocess_image(pil_image: Image.Image, target_size: int = 224) -> np.ndarray:
        """
        Center-crop to square and resize to (224, 224), matching @teachablemachine/image cropTo,
        then normalize pixel values from [0, 255] to [-1.0, 1.0].
        """
        rgb = pil_image.convert("RGB")
        w, h = rgb.size
        min_dim = min(w, h)
        left = (w - min_dim) // 2
        top = (h - min_dim) // 2
        cropped = rgb.crop((left, top, left + min_dim, top + min_dim))
        resized = cropped.resize((target_size, target_size), Image.Resampling.BILINEAR)
        arr = np.asarray(resized, dtype=np.float32)
        return (arr / 127.0) - 1.0

    @staticmethod
    def _pad_same(x: np.ndarray, kh: int, kw: int, sh: int, sw: int) -> np.ndarray:
        h, w, _ = x.shape
        out_h = math.ceil(h / sh)
        out_w = math.ceil(w / sw)
        pad_h = max((out_h - 1) * sh + kh - h, 0)
        pad_w = max((out_w - 1) * sw + kw - w, 0)
        pad_top = pad_h // 2
        pad_bottom = pad_h - pad_top
        pad_left = pad_w // 2
        pad_right = pad_w - pad_left
        if pad_h == 0 and pad_w == 0:
            return x
        return np.pad(x, ((pad_top, pad_bottom), (pad_left, pad_right), (0, 0)), mode="constant")

    def _conv2d(self, x: np.ndarray, lname: str, cfg: Dict[str, Any]) -> np.ndarray:
        kernel = self.weights[f"{lname}/kernel"]  # (kh, kw, cin, cout)
        kh, kw, cin, cout = kernel.shape
        sh, sw = cfg.get("strides", [1, 1])
        padding = cfg.get("padding", "valid")

        if padding == "same":
            x = self._pad_same(x, kh, kw, sh, sw)

        if kh == 1 and kw == 1 and sh == 1 and sw == 1:
            h, w, _ = x.shape
            out = x.reshape(-1, cin) @ kernel.reshape(cin, cout)
            out = out.reshape(h, w, cout)
        else:
            patches = np.lib.stride_tricks.sliding_window_view(x, (kh, kw), axis=(0, 1))
            patches = patches[::sh, ::sw]  # (oh, ow, cin, kh, kw)
            oh, ow = patches.shape[:2]
            patches_2d = np.ascontiguousarray(patches).reshape(oh * ow, cin * kh * kw)
            k_2d = np.ascontiguousarray(kernel.transpose(2, 0, 1, 3)).reshape(cin * kh * kw, cout)
            out = (patches_2d @ k_2d).reshape(oh, ow, cout)

        if cfg.get("use_bias", False) and f"{lname}/bias" in self.weights:
            out = out + self.weights[f"{lname}/bias"]
        return out

    def _depthwise_conv2d(self, x: np.ndarray, lname: str, cfg: Dict[str, Any]) -> np.ndarray:
        kernel = self.weights[f"{lname}/depthwise_kernel"]  # (kh, kw, cin, dm=1)
        kh, kw, cin, dm = kernel.shape
        sh, sw = cfg.get("strides", [1, 1])
        padding = cfg.get("padding", "valid")

        if padding == "same":
            x = self._pad_same(x, kh, kw, sh, sw)

        patches = np.lib.stride_tricks.sliding_window_view(x, (kh, kw), axis=(0, 1))
        patches = patches[::sh, ::sw]  # (oh, ow, cin, kh, kw)
        k_t = kernel[:, :, :, 0].transpose(2, 0, 1)  # (cin, kh, kw)
        out = np.einsum("hwckl,ckl->hwc", patches, k_t, optimize=True)

        if cfg.get("use_bias", False) and f"{lname}/bias" in self.weights:
            out = out + self.weights[f"{lname}/bias"]
        return out

    def predict(self, pil_image: Image.Image) -> List[Tuple[str, float]]:
        """
        Runs full forward pass on a PIL Image and returns all (label, probability)
        pairs sorted descending by probability.
        """
        if not self.loaded:
            raise RuntimeError("TeachableMachineNumpyModel is not loaded.")

        x = self.preprocess_image(pil_image, self.image_size)
        tensors: Dict[str, np.ndarray] = {}

        for layer in self.backbone_layers:
            cls_name = layer["class_name"]
            cfg = layer["config"]
            lname = cfg["name"]
            inbound = layer.get("inbound_nodes", [])

            if cls_name == "InputLayer":
                tensors[lname] = x
                continue

            if cls_name == "Add":
                in_names = [node[0] for node in inbound[0]]
                tensors[lname] = tensors[in_names[0]] + tensors[in_names[1]]
                continue

            src_name = inbound[0][0][0]
            inp = tensors[src_name]

            if cls_name == "ZeroPadding2D":
                (pt, pb), (pl, pr) = cfg["padding"]
                tensors[lname] = np.pad(inp, ((pt, pb), (pl, pr), (0, 0)), mode="constant")
            elif cls_name == "Conv2D":
                tensors[lname] = self._conv2d(inp, lname, cfg)
            elif cls_name == "DepthwiseConv2D":
                tensors[lname] = self._depthwise_conv2d(inp, lname, cfg)
            elif cls_name == "BatchNormalization":
                scale, shift = self.bn_params[lname]
                tensors[lname] = inp * scale + shift
            elif cls_name == "ReLU":
                max_val = cfg.get("max_value")
                if max_val is not None:
                    tensors[lname] = np.clip(inp, 0.0, float(max_val))
                else:
                    tensors[lname] = np.maximum(inp, 0.0)
            else:
                raise ValueError(f"Unsupported layer type in backbone: {cls_name}")

        # GlobalAveragePooling2D over spatial dims (H, W)
        feat = tensors[self.backbone_output_node].mean(axis=(0, 1))

        # Classification head (Dense layers)
        h = feat
        for layer in self.head_layers:
            cls_name = layer["class_name"]
            cfg = layer["config"]
            lname = cfg["name"]
            if cls_name != "Dense":
                raise ValueError(f"Unsupported head layer: {cls_name}")
            w = self.weights[f"{lname}/kernel"]
            h = h @ w
            if cfg.get("use_bias", False) and f"{lname}/bias" in self.weights:
                h = h + self.weights[f"{lname}/bias"]
            act = cfg.get("activation", "linear")
            if act == "relu":
                h = np.maximum(h, 0.0)
            elif act == "softmax":
                e = np.exp(h - np.max(h))
                h = e / np.sum(e)

        probs = h.tolist()
        results = sorted(zip(self.labels, probs), key=lambda item: item[1], reverse=True)
        return results
