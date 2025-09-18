import type { CompressionSettings } from './types';

export const DEFAULT_COMPRESSION_SETTINGS: CompressionSettings = {
  resolution: 'original',
  quality: 'Medium',
  startTime: 0,
  endTime: 0,
  format: 'webm',
};

export const QUALITY_BITRATES: Record<CompressionSettings['quality'], number> = {
  Low: 1_000_000, // 1 Mbps
  Medium: 2_500_000, // 2.5 Mbps
  High: 5_000_000, // 5 Mbps
};

export const RESOLUTION_PRESETS = [
    { label: 'Original', value: 'original' },
    { label: '1080p (1920x1080)', value: '1920x1080' },
    { label: '720p (1280x720)', value: '1280x720' },
    { label: '480p (854x480)', value: '854x480' },
    { label: '360p (640x360)', value: '640x360' },
];