import React from 'react';
import { DownloadIcon } from './icons';

interface ResultDisplayProps {
  originalSize?: number;
  compressedSize: number | null;
  compressedUrl: string | null;
  isCompressing: boolean;
  progress: number;
  error: string | null;
  format?: string;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({
  originalSize,
  compressedSize,
  compressedUrl,
  isCompressing,
  progress,
  error,
  format
}) => {
    
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${['B', 'KB', 'MB', 'GB'][i]}`;
  };

  const reductionPercent = originalSize && compressedSize ?
    ((originalSize - compressedSize) / originalSize * 100).toFixed(1) : 0;

  if (isCompressing) {
    return (
      <div className="bg-slate-800 p-6 rounded-lg text-center">
        <h3 className="text-xl font-semibold mb-3">Compressing...</h3>
        <div className="w-full bg-slate-700 rounded-full h-4">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-500 h-4 rounded-full transition-all duration-200"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <p className="mt-2 text-lg font-mono text-slate-300">{progress.toFixed(0)}%</p>
      </div>
    );
  }
  
  if (error) {
    return (
        <div className="bg-red-900/50 border border-red-700 p-4 rounded-lg text-center">
            <h3 className="text-xl font-semibold text-red-300 mb-2">Compression Failed</h3>
            <p className="text-red-300">{error}</p>
        </div>
    );
  }

  if (!compressedUrl || compressedSize === null) {
    return (
      <div className="bg-slate-800 p-6 rounded-lg text-center h-full flex flex-col justify-center">
        <h3 className="text-xl font-semibold text-slate-400">Your compressed video will appear here.</h3>
        <p className="text-slate-500">Adjust the settings and click "Compress Video".</p>
      </div>
    );
  }

  const fileExtension = format || 'webm';

  return (
    <div className="bg-slate-800 p-6 rounded-lg">
      <h3 className="text-2xl font-bold mb-4 text-center">Compression Complete!</h3>
      <div className="flex flex-col md:flex-row gap-4 items-center justify-around text-center p-4 bg-slate-900/50 rounded-md">
        <div>
          <p className="text-slate-400">Original Size</p>
          <p className="text-xl font-semibold">{originalSize ? formatSize(originalSize) : 'N/A'}</p>
        </div>
        <div className="text-green-400">
          <p className="text-slate-400">New Size</p>
          <p className="text-xl font-bold">{formatSize(compressedSize)}</p>
        </div>
        <div>
          <p className="text-slate-400">Reduction</p>
          <p className="text-xl font-semibold">{reductionPercent}%</p>
        </div>
      </div>
      <div className="mt-4">
        <video src={compressedUrl} controls className="w-full rounded-md aspect-video" />
      </div>
      <a
        href={compressedUrl}
        download={`compressed_video.${fileExtension}`}
        className="mt-4 w-full py-3 bg-green-600 text-white font-bold text-lg rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
      >
        <DownloadIcon />
        Download Video
      </a>
    </div>
  );
};

export default ResultDisplay;