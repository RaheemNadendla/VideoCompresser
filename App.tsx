
import React, { useState, useRef, useCallback } from 'react';
import type { CompressionSettings, VideoMetadata } from './types';
import { DEFAULT_COMPRESSION_SETTINGS } from './constants';
import FileUploader from './components/FileUploader';
import SettingsPanel from './components/SettingsPanel';
import VideoPreview from './components/VideoPreview';
import ResultDisplay from './components/ResultDisplay';
import { compressVideo } from './services/videoCompressor';
import { HeaderIcon } from './components/icons';

export default function App() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoMetadata, setVideoMetadata] = useState<VideoMetadata | null>(null);
  const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_COMPRESSION_SETTINGS);
  
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const resetState = () => {
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    if (compressedUrl) URL.revokeObjectURL(compressedUrl);

    setVideoFile(null);
    setVideoSrc(null);
    setVideoMetadata(null);
    setSettings(DEFAULT_COMPRESSION_SETTINGS);
    setIsCompressing(false);
    setCompressionProgress(0);
    setCompressedUrl(null);
    setCompressedSize(null);
    setError(null);
  };

  const handleFileChange = (file: File) => {
    resetState();
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
  };

  const handleVideoError = () => {
    const errorMsg = "The selected video format is not supported by your browser. Please try a different file (e.g., MP4 or WebM).";
    resetState();
    setError(errorMsg);
  };

  const handleMetadataLoaded = () => {
    if (videoRef.current) {
      // FIX: Cast videoRef.current to `any` to access video properties missing from DOM typings.
      const { duration, videoWidth, videoHeight } = videoRef.current as any;
      const metadata = {
        duration,
        width: videoWidth,
        height: videoHeight,
        size: videoFile?.size || 0,
      };
      setVideoMetadata(metadata);
      setSettings(prev => ({
        ...prev,
        startTime: 0,
        endTime: duration,
        resolution: `${videoWidth}x${videoHeight}`,
      }));
    }
  };
  
  const handleCompress = useCallback(async () => {
    if (!videoRef.current || !videoFile) {
      setError("No video file loaded.");
      return;
    }

    setIsCompressing(true);
    setError(null);
    setCompressedUrl(null);
    setCompressedSize(null);
    setCompressionProgress(0);

    try {
      const compressedBlob = await compressVideo(
        videoRef.current,
        settings,
        (progress) => setCompressionProgress(progress)
      );
      const url = URL.createObjectURL(compressedBlob);
      setCompressedUrl(url);
      setCompressedSize(compressedBlob.size);
    } catch (err) {
      console.error("Compression failed:", err);
      setError(err instanceof Error ? err.message : "An unknown error occurred during compression.");
    } finally {
      setIsCompressing(false);
    }
  }, [videoFile, settings]);

  return (
    <div className="min-h-screen bg-slate-900 text-gray-200 font-sans">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <div className="flex items-center justify-center gap-4 mb-2">
            <HeaderIcon />
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              AI Video Compressor
            </h1>
          </div>
          <p className="text-lg text-slate-400">
            Intelligently reduce video file sizes with custom settings and AI-powered suggestions.
          </p>
        </header>

        {!videoFile && <FileUploader onFileChange={handleFileChange} error={error} />}

        {videoFile && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <VideoPreview
                videoSrc={videoSrc}
                videoRef={videoRef}
                onMetadataLoaded={handleMetadataLoaded}
                settings={settings}
                onTimeUpdate={setSettings}
                videoMetadata={videoMetadata}
                onError={handleVideoError}
              />
               <ResultDisplay
                originalSize={videoMetadata?.size}
                compressedSize={compressedSize}
                compressedUrl={compressedUrl}
                isCompressing={isCompressing}
                progress={compressionProgress}
                error={error}
                format={settings.format}
              />
            </div>
            <div className="lg:col-span-2">
              <SettingsPanel
                settings={settings}
                onSettingsChange={setSettings}
                videoMetadata={videoMetadata}
                isCompressing={isCompressing}
                onCompress={handleCompress}
                onReset={resetState}
              />
            </div>
          </div>
        )}
      </main>
       <footer className="text-center p-4 mt-8 text-slate-500 text-sm">
        <p>Powered by Browser-side Web APIs & Gemini. Your videos are processed locally and never uploaded.</p>
      </footer>
    </div>
  );
}
