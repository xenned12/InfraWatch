import { useState, useRef, useEffect, useCallback } from 'react';

interface UseCameraOptions {
  facingMode: 'user' | 'environment';
  idealWidth: number;
  idealHeight: number;
  fallbackErrorMessage: string;
}

/**
 * Manages live WebRTC camera stream lifecycle and attaches it cleanly to a video element.
 */
export function useCamera({
  facingMode,
  idealWidth,
  idealHeight,
  fallbackErrorMessage
}: UseCameraOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API unavailable in this browser environment.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: idealWidth },
          height: { ideal: idealHeight }
        },
        audio: false
      });
      streamRef.current = stream;
      setIsActive(true);
    } catch {
      setError(fallbackErrorMessage);
      setIsActive(false);
    }
  }, [facingMode, idealWidth, idealHeight, fallbackErrorMessage]);

  // Bind MediaStream once video element is mounted and active
  useEffect(() => {
    if (isActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isActive]);

  // Clean up media tracks on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return {
    videoRef,
    isActive,
    error,
    startCamera,
    stopCamera
  };
}
