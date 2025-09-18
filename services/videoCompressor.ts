
import type { CompressionSettings } from '../types';
import { QUALITY_BITRATES } from '../constants';

const getMimeType = (format: string): string => {
    // FIX: Access MediaRecorder from the window object to fix type errors.
    const MediaRecorder = (window as any).MediaRecorder;
    switch(format) {
        case 'mp4': return 'video/mp4';
        case 'mov': return 'video/quicktime';
        case 'mkv': return 'video/x-matroska';
        case 'wmv': return 'video/x-ms-wmv';
        case 'webm':
        default:
            // Prefer VP9 for better compression, but fall back to standard webm
            return MediaRecorder && MediaRecorder.isTypeSupported('video/webm; codecs=vp9') 
                ? 'video/webm; codecs=vp9' 
                : 'video/webm';
    }
}


export const compressVideo = (
  videoElement: HTMLVideoElement,
  settings: CompressionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    // FIX: Cast videoElement to `any` to access properties missing from DOM typings.
    const [targetWidth, targetHeight] = settings.resolution === 'original'
      ? [(videoElement as any).videoWidth, (videoElement as any).videoHeight]
      : settings.resolution.split('x').map(Number);

    if (!targetWidth || !targetHeight) {
      return reject(new Error("Invalid resolution setting."));
    }
    
    // FIX: Use window.document to fix "Cannot find name 'document'" error.
    const canvas = (window as any).document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return reject(new Error("Could not get canvas context."));
    }

    const stream = canvas.captureStream(30); // 30 FPS
    
    const mimeType = getMimeType(settings.format);
    
    // FIX: Access MediaRecorder from the window object. Renamed variable to MediaRecorderConstructor to avoid shadowing the global MediaRecorder type.
    const MediaRecorderConstructor = (window as any).MediaRecorder;

    if (!MediaRecorderConstructor || !MediaRecorderConstructor.isTypeSupported(mimeType)) {
        return reject(new Error(`Format ${settings.format} (${mimeType}) is not supported by this browser.`));
    }

    // FIX: Changed MediaRecorder type to `any` to resolve "Cannot find name 'MediaRecorder'" error.
    let mediaRecorder: any;
    try {
        mediaRecorder = new MediaRecorderConstructor(stream, {
          mimeType: mimeType,
          videoBitsPerSecond: QUALITY_BITRATES[settings.quality],
        });
    } catch(e) {
       console.error("Error creating MediaRecorder:", e);
       return reject(new Error('Could not create MediaRecorder with the selected settings.'));
    }

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (event: any) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const actualMimeType = chunks[0]?.type || mimeType;
      const compressedBlob = new Blob(chunks, { type: actualMimeType });
      resolve(compressedBlob);
      onProgress(100);
    };

    mediaRecorder.onerror = (event: any) => {
      console.error('MediaRecorder error:', event);
      reject(new Error('An error occurred with the MediaRecorder.'));
    };
    
    mediaRecorder.start();

    // FIX: Cast videoElement to `any` to access properties.
    (videoElement as any).currentTime = settings.startTime;
    (videoElement as any).muted = true; // Mute to avoid playing sound
    (videoElement as any).play().catch(reject);

    let animationFrameId: number;

    const drawFrame = () => {
      // FIX: Cast videoElement to `any` to access properties.
      const vid = videoElement as any;
      if (vid.paused || vid.ended || vid.currentTime >= settings.endTime) {
        if(mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
        vid.pause();
        vid.currentTime = settings.startTime;
        vid.muted = false; // Unmute
        cancelAnimationFrame(animationFrameId);
        return;
      }
      
      ctx.drawImage(videoElement, 0, 0, targetWidth, targetHeight);

      const progress = ((vid.currentTime - settings.startTime) / (settings.endTime - settings.startTime)) * 100;
      onProgress(Math.min(100, Math.max(0, progress)));
      
      animationFrameId = requestAnimationFrame(drawFrame);
    };

    // Use 'seeked' event to ensure drawing starts after seeking
    const onSeeked = () => {
        // FIX: Cast videoElement to `any` to use removeEventListener.
        (videoElement as any).removeEventListener('seeked', onSeeked);
        drawFrame();
    }
    // FIX: Cast videoElement to `any` to use addEventListener.
    (videoElement as any).addEventListener('seeked', onSeeked);
  });
};
