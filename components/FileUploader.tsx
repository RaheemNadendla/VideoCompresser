

import React, { useState, useCallback } from 'react';
import { UploadIcon } from './icons';

interface FileUploaderProps {
  onFileChange: (file: File) => void;
  error?: string | null;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onFileChange, error }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (files: FileList | null) => {
    if (files && files[0] && files[0].type.startsWith('video/')) {
      onFileChange(files[0]);
    }
  };

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    // FIX: Cast e.dataTransfer to `any` to access the `files` property.
    handleFile((e.dataTransfer as any).files);
  }, [onFileChange]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // FIX: Explicitly cast `e.target` to `HTMLInputElement` to resolve a TypeScript type error where the 'files' property was not found.
    handleFile((e.target as HTMLInputElement).files);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <label
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
          ${isDragging ? 'border-purple-500 bg-slate-700' : 'border-slate-600 bg-slate-800 hover:bg-slate-700'}`}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <UploadIcon className={`w-12 h-12 mb-4 text-slate-400 transition-transform duration-300 ${isDragging ? 'scale-110' : ''}`} />
          <p className="mb-2 text-lg text-slate-300">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-sm text-slate-500">MP4, MOV, WEBM, AVI, MKV, WMV</p>
        </div>
        <input id="dropzone-file" type="file" className="hidden" accept=".mp4,.mov,.webm,.wmv,.mkv,.avi,video/*" onChange={handleInputChange} />
      </label>
       {error && (
        <div role="alert" className="mt-4 p-4 bg-red-900/40 border border-red-700/60 rounded-lg text-center">
          <p className="font-bold text-red-300">Unsupported Video File</p>
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
