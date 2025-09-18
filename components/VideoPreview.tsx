

import React, { useRef, useEffect, useCallback, useState } from 'react';
import type { CompressionSettings, VideoMetadata } from '../types';

interface VideoPreviewProps {
  videoSrc: string | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  onMetadataLoaded: () => void;
  settings: CompressionSettings;
  onTimeUpdate: (settings: CompressionSettings) => void;
  videoMetadata: VideoMetadata | null;
  onError: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
}

const formatTime = (time: number) => new Date(time * 1000).toISOString().substr(14, 5);
const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${['B', 'KB', 'MB', 'GB'][i]}`;
};


const VideoPreview: React.FC<VideoPreviewProps> = ({
  videoSrc,
  videoRef,
  onMetadataLoaded,
  settings,
  onTimeUpdate,
  videoMetadata,
  onError,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    // FIX: Cast videoRef.current to `any` to access video properties.
    const video = videoRef.current as any;
    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => {
        if(video.currentTime > settings.endTime) {
            video.currentTime = settings.startTime;
            video.pause();
        }
        setCurrentTime(video.currentTime);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [videoRef, settings.endTime, settings.startTime]);

  const togglePlay = () => {
    if (videoRef.current) {
      // FIX: Cast videoRef.current to `any` to access video properties.
      const video = videoRef.current as any;
      if (video.paused) {
        if(video.currentTime < settings.startTime || video.currentTime > settings.endTime) {
            video.currentTime = settings.startTime;
        }
        video.play();
      } else {
        video.pause();
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if(videoRef.current){
        // FIX: Explicitly cast `e.target` to `HTMLInputElement` to resolve a TypeScript type error where the 'value' property was not found.
        const newTime = parseFloat((e.target as HTMLInputElement).value);
        (videoRef.current as any).currentTime = newTime;
        setCurrentTime(newTime);
    }
  }

  return (
    <div className="bg-slate-800 p-4 rounded-lg shadow-lg">
      <div className="relative aspect-video bg-black rounded-md overflow-hidden group">
        {videoSrc && (
          <video
            ref={videoRef}
            src={videoSrc}
            onLoadedMetadata={onMetadataLoaded}
            onError={onError}
            className="w-full h-full"
          />
        )}
        <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={togglePlay}>
          <button className="text-white text-6xl">
            {isPlaying ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="currentColor"><path d="M14.016 5.016h3.984v13.969h-3.984v-13.969zM6 18.984v-13.969h3.984v13.969h-3.984z"></path></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="currentColor"><path d="M8.016 5.016l10.969 6.984-10.969 6.984v-13.969z"></path></svg>
            )}
          </button>
        </div>
      </div>
      
      {videoMetadata && (
        <>
        <div className="mt-4">
            <input type="range" min={0} max={videoMetadata.duration} value={currentTime} onChange={handleSeek} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
        </div>
        <div className="mt-2 text-sm text-slate-400 flex justify-between">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(videoMetadata.duration)}</span>
        </div>
        <Trimmer settings={settings} onTimeUpdate={onTimeUpdate} videoMetadata={videoMetadata} videoRef={videoRef}/>
        <div className="mt-4 flex justify-around text-center text-sm bg-slate-900/50 p-3 rounded-md">
            <div>
                <p className="font-semibold text-slate-300">Original Size</p>
                <p>{formatSize(videoMetadata.size)}</p>
            </div>
            <div>
                <p className="font-semibold text-slate-300">Resolution</p>
                <p>{videoMetadata.width}x{videoMetadata.height}</p>
            </div>
            <div>
                <p className="font-semibold text-slate-300">Duration</p>
                <p>{formatTime(videoMetadata.duration)}</p>
            </div>
        </div>
        </>
      )}
    </div>
  );
};


// Custom Trimmer component
interface TrimmerProps {
    settings: CompressionSettings;
    onTimeUpdate: (settings: CompressionSettings) => void;
    videoMetadata: VideoMetadata;
    videoRef: React.RefObject<HTMLVideoElement>;
}

const Trimmer: React.FC<TrimmerProps> = ({ settings, onTimeUpdate, videoMetadata, videoRef }) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const [dragging, setDragging] = useState<'start' | 'end' | null>(null);

    const handleTimeChange = useCallback((newStartTime: number, newEndTime: number) => {
        onTimeUpdate({
            ...settings,
            startTime: Math.max(0, Math.min(newStartTime, newEndTime)),
            endTime: Math.min(videoMetadata.duration, Math.max(newStartTime, newEndTime)),
        });
    }, [onTimeUpdate, settings, videoMetadata.duration]);

    // FIX: Use `any` for the event type as MouseEvent seems to be incomplete or missing.
    const handleMouseMove = useCallback((e: any) => {
        if (!dragging || !trackRef.current) return;
        
        // FIX: Cast trackRef.current to `any` to access getBoundingClientRect.
        const trackRect = (trackRef.current as any).getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (e.clientX - trackRect.left) / trackRect.width));
        const time = percent * videoMetadata.duration;

        if (dragging === 'start') {
            handleTimeChange(time, settings.endTime);
        } else {
            handleTimeChange(settings.startTime, time);
        }
    }, [dragging, videoMetadata.duration, settings.startTime, settings.endTime, handleTimeChange]);

    const handleMouseUp = useCallback(() => {
        if (dragging && videoRef.current) {
            // FIX: Cast videoRef.current to `any` to access currentTime.
            (videoRef.current as any).currentTime = dragging === 'start' ? settings.startTime : settings.endTime;
        }
        setDragging(null);
    }, [dragging, settings.startTime, settings.endTime, videoRef]);

    useEffect(() => {
        if (dragging) {
            // FIX: Cast window to `any` to use addEventListener/removeEventListener.
            (window as any).addEventListener('mousemove', handleMouseMove);
            (window as any).addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            // FIX: Cast window to `any` to use addEventListener/removeEventListener.
            (window as any).removeEventListener('mousemove', handleMouseMove);
            (window as any).removeEventListener('mouseup', handleMouseUp);
        };
    }, [dragging, handleMouseMove, handleMouseUp]);
    
    const startPercent = (settings.startTime / videoMetadata.duration) * 100;
    const endPercent = (settings.endTime / videoMetadata.duration) * 100;
    
    return (
        <div className="mt-4 px-2">
            <div ref={trackRef} className="relative w-full h-6 flex items-center">
                <div className="h-1.5 w-full bg-slate-600 rounded-full"></div>
                <div 
                    className="absolute h-1.5 bg-purple-500 rounded-full" 
                    style={{ left: `${startPercent}%`, width: `${endPercent - startPercent}%`}}
                ></div>
                
                {/* Start Handle */}
                <div 
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-md cursor-pointer border-4 border-purple-500" 
                    style={{ left: `${startPercent}%` }}
                    onMouseDown={() => setDragging('start')}
                />
                
                {/* End Handle */}
                <div 
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-md cursor-pointer border-4 border-purple-500" 
                    style={{ left: `${endPercent}%` }}
                    onMouseDown={() => setDragging('end')}
                />
            </div>
        </div>
    );
};

export default VideoPreview;
