import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional, Dict, Any
from app.models.schemas import DetectionResult, VideoDetectionSummary
from app.services.vision_service import vision_service
from app.data.seed_data import BREED_ENCYCLOPEDIA

router = APIRouter(prefix="/api/vision", tags=["Computer Vision"])

@router.post("/detect", response_model=DetectionResult)
async def detect_animal_and_breed(
    file: Optional[UploadFile] = File(None),
    image_base64: Optional[str] = Form(None)
):
    """
    Run high-accuracy 23-class Teachable Machine MobileNetV2 animal & breed classification.
    Accepts either multipart file upload or webcam base64 data string.
    """
    image_bytes = None
    filename = "upload.jpg"

    if file:
        image_bytes = await file.read()
        filename = file.filename or "upload.jpg"
    elif image_base64:
        try:
            # Strip data URL prefix if present e.g. "data:image/jpeg;base64,..."
            if "," in image_base64:
                image_base64 = image_base64.split(",")[1]
            image_bytes = base64.b64decode(image_base64)
            filename = "webcam_capture.jpg"
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 image data: {str(e)}")

    if not image_bytes:
        raise HTTPException(status_code=400, detail="No image provided. Please upload a file or base64 webcam capture.")

    try:
        result = await vision_service.detect_and_classify_async(image_bytes, filename=filename)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

@router.post("/detect-video", response_model=VideoDetectionSummary)
async def detect_video_frames(
    file: UploadFile = File(...)
):
    """
    Samples video frames at periodic intervals to detect animals and classify breeds across time.
    """
    try:
        video_bytes = await file.read()
        return vision_service.sample_video_frames(video_bytes)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Video processing error: {str(e)}")

@router.get("/supported-breeds", response_model=Dict[str, Any])
def get_supported_breeds():
    """Returns the encyclopedia of supported canine and feline species and breeds."""
    return BREED_ENCYCLOPEDIA
