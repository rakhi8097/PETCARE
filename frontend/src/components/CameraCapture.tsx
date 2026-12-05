'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, X, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (base64Image: string) => void;
  onClose?: () => void;
}

export function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera API is unavailable in this browser context. Please upload an image file instead.');
      return;
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch {
      setError(
        'Unable to access camera. Please verify camera permissions in your browser or upload a photo file.'
      );
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  function handleCapture() {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const rawW = video.videoWidth || 640;
    const rawH = video.videoHeight || 480;
    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(rawW, rawH));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(rawW * scale);
    canvas.height = Math.round(rawH * scale);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.85);
      stopCamera();
      onCapture(base64);
    }
  }

  function toggleCamera() {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-md">
      <div className="relative bg-slate-950 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border-2 border-ink">
        {/* Top Controls */}
        <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
          <div className="px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-headline font-bold flex items-center gap-2 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-brand-orange animate-ping" />
            Live Pet Camera
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose?.();
            }}
            aria-label="Close camera"
            className="p-2 rounded-full bg-black/70 backdrop-blur-md text-white hover:bg-black/90 transition-colors border border-white/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Canvas Container */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="p-6 text-center text-rose-300 max-w-sm space-y-3">
              <AlertCircle className="w-10 h-10 mx-auto text-rose-400" />
              <p className="text-sm font-semibold">{error}</p>
              <button
                type="button"
                onClick={startCamera}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-full text-xs font-headline font-bold border border-white/20"
              >
                Retry Camera
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}

          {/* Detection Crosshair Overlay Guide */}
          {!error && (
            <div className="absolute inset-8 border-2 border-dashed border-brand-orange/70 rounded-2xl pointer-events-none flex items-center justify-center">
              <span className="text-[11px] font-mono text-white bg-black/60 px-2.5 py-1 rounded-full">
                Position pet within target zone
              </span>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="p-5 bg-slate-900 flex items-center justify-around">
          <button
            type="button"
            onClick={toggleCamera}
            className="p-3 rounded-2xl bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 transition-colors"
            title="Switch Front/Rear Camera"
          >
            <RefreshCw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleCapture}
            disabled={Boolean(error)}
            className="flex items-center gap-2 px-8 py-3 bg-brand-orange hover:bg-brand-orange/90 text-on-brand-orange border-2 border-ink rounded-full font-headline font-bold shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            <Camera className="w-5 h-5" />
            <span>Capture Photo</span>
          </button>

          <div className="w-11" />
        </div>
      </div>
    </div>
  );
}
