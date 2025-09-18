
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import type { CompressionSettings, VideoMetadata } from '../types';
import { RESOLUTION_PRESETS } from '../constants';
import { getAiSuggestions } from '../services/geminiService';
import { AiIcon, ResetIcon } from './icons';

interface SettingsPanelProps {
  settings: CompressionSettings;
  onSettingsChange: (settings: CompressionSettings) => void;
  videoMetadata: VideoMetadata | null;
  isCompressing: boolean;
  onCompress: () => void;
  onReset: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSettingsChange,
  videoMetadata,
  isCompressing,
  onCompress,
  onReset
}) => {
  const [aiGoal, setAiGoal] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const availableFormats = useMemo(() => {
    // FIX: Cast window to `any` to check for MediaRecorder property.
    if (typeof window === 'undefined' || !(window as any).MediaRecorder) {
      return [{ label: 'WebM', value: 'webm' }]; // Fallback for SSR or unsupported API
    }
    const formatsToCheck = [
      { label: 'WebM', value: 'webm', mime: 'video/webm' },
      { label: 'MP4', value: 'mp4', mime: 'video/mp4' },
      { label: 'MKV', value: 'mkv', mime: 'video/x-matroska' },
      { label: 'MOV', value: 'mov', mime: 'video/quicktime' },
      { label: 'WMV', value: 'wmv', mime: 'video/x-ms-wmv' },
    ];

    const supported = formatsToCheck.filter(format => {
      const mimeTypeWithCodec = format.value === 'webm' ? 'video/webm; codecs=vp9' : format.mime;
      // FIX: Access MediaRecorder from the window object.
      const MediaRecorder = (window as any).MediaRecorder;
      return MediaRecorder.isTypeSupported(mimeTypeWithCodec) || MediaRecorder.isTypeSupported(format.mime);
    });

    if (supported.length === 0) {
      // Final fallback to basic webm if nothing else is supported
      // FIX: Access MediaRecorder from the window object.
      if ((window as any).MediaRecorder.isTypeSupported('video/webm')) {
        return [{ label: 'WebM', value: 'webm' }];
      }
      return [];
    }
    return supported;
  }, []);

  useEffect(() => {
    // If the current format is not supported, switch to the first available one.
    if (availableFormats.length > 0 && !availableFormats.some(f => f.value === settings.format)) {
      onSettingsChange({ ...settings, format: availableFormats[0].value });
    }
  }, [availableFormats, settings.format, onSettingsChange]);

  const handleAiSuggest = useCallback(async () => {
    if (!videoMetadata || !aiGoal) return;
    setIsAiLoading(true);
    setAiError(null);
    try {
      const suggestion = await getAiSuggestions(videoMetadata, aiGoal);
      if (suggestion) {
        onSettingsChange({ ...settings, ...suggestion });
      }
    } catch (error) {
        setAiError(error instanceof Error ? error.message : "Failed to get AI suggestion.");
    } finally {
      setIsAiLoading(false);
    }
  }, [videoMetadata, aiGoal, onSettingsChange, settings]);
  
  const handleQualityChange = (quality: CompressionSettings['quality']) => {
    onSettingsChange({ ...settings, quality });
  };

  return (
    <div className="bg-slate-800 p-6 rounded-lg shadow-lg space-y-6 sticky top-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <button onClick={onReset} className="text-slate-400 hover:text-white transition-colors p-1" title="Start over">
          <ResetIcon />
        </button>
      </div>

      {/* AI Suggestions */}
      <div className="space-y-2 p-4 bg-slate-900/50 rounded-md">
        <label htmlFor="ai-goal" className="flex items-center gap-2 font-semibold text-purple-400">
          <AiIcon /> AI Suggestions
        </label>
        <p className="text-sm text-slate-400">Describe your goal (e.g., "for an email attachment")</p>
        <div className="flex gap-2">
          <input
            id="ai-goal"
            type="text"
            value={aiGoal}
            // FIX: Added type to event parameter to correctly access `e.target.value`.
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAiGoal(e.target.value)}
            placeholder="Compress for social media"
            className="w-full bg-slate-700 text-white placeholder-slate-500 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
            disabled={isAiLoading || !videoMetadata}
          />
          <button
            onClick={handleAiSuggest}
            disabled={isAiLoading || !aiGoal || !videoMetadata}
            className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-md text-sm hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            {isAiLoading ? '...' : 'Get'}
          </button>
        </div>
        {aiError && <p className="text-xs text-red-400 mt-1">{aiError}</p>}
      </div>

      {/* Resolution */}
      <div className="space-y-2">
        <label htmlFor="resolution" className="font-semibold">Resolution</label>
        <select
          id="resolution"
          value={settings.resolution}
          // FIX: Added type to event parameter to correctly access `e.target.value`.
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onSettingsChange({ ...settings, resolution: e.target.value })}
          className="w-full bg-slate-700 text-white rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          {RESOLUTION_PRESETS.map(preset => (
            <option key={preset.value} value={preset.value} disabled={videoMetadata ? (preset.value !== 'original' && parseInt(preset.value.split('x')[0]) > videoMetadata.width) : false}>
              {preset.label}
            </option>
          ))}
        </select>
      </div>

      {/* Quality */}
      <div className="space-y-2">
        <label className="font-semibold">Quality</label>
        <div className="grid grid-cols-3 gap-2">
          {(['Low', 'Medium', 'High'] as const).map(q => (
            <button
              key={q}
              onClick={() => handleQualityChange(q)}
              className={`py-2 rounded-md font-semibold transition-all duration-200 ${
                settings.quality === q ? 'bg-blue-600 text-white scale-105 shadow-md' : 'bg-slate-700 hover:bg-slate-600'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 text-center pt-1">Lower quality results in a smaller file size.</p>
      </div>

      {/* Output Format */}
      <div className="space-y-2">
        <label htmlFor="format" className="font-semibold">Output Format</label>
        <select
          id="format"
          value={settings.format}
          // FIX: Added type to event parameter to correctly access `e.target.value`.
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onSettingsChange({ ...settings, format: e.target.value })}
          className="w-full bg-slate-700 text-white rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          disabled={availableFormats.length <= 1}
        >
          {availableFormats.map(format => (
            <option key={format.value} value={format.value}>
              {format.label}
            </option>
          ))}
        </select>
      </div>

      {/* Duration/Trim */}
      <div className="space-y-2">
        <label className="font-semibold">Trim Duration</label>
        <div className="flex items-center gap-2 text-sm">
          <input
            type="text"
            readOnly
            value={new Date(settings.startTime * 1000).toISOString().substr(14, 5)}
            className="w-full bg-slate-700 text-center rounded-md p-2"
          />
          <span className="text-slate-400">-</span>
          <input
            type="text"
            readOnly
            value={new Date(settings.endTime * 1000).toISOString().substr(14, 5)}
            className="w-full bg-slate-700 text-center rounded-md p-2"
          />
        </div>
      </div>
      
      <button
        onClick={onCompress}
        disabled={isCompressing || !videoMetadata}
        className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold text-lg rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed disabled:scale-100"
      >
        {isCompressing ? 'Compressing...' : 'Compress Video'}
      </button>
    </div>
  );
};

export default SettingsPanel;
