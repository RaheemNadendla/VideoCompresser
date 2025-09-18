export interface CompressionSettings {
  resolution: string;
  quality: 'Low' | 'Medium' | 'High';
  startTime: number;
  endTime: number;
  format: string;
}

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  size: number;
}

export interface AiSuggestion {
    resolution: string;
    quality: 'Low' | 'Medium' | 'High';
    startTime: number;
    endTime: number;
}