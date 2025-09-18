
import { GoogleGenAI, Type } from "@google/genai";
import type { AiSuggestion, VideoMetadata } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const suggestionSchema = {
    type: Type.OBJECT,
    properties: {
        resolution: {
            type: Type.STRING,
            description: "The suggested output resolution in 'widthxheight' format. e.g., '1280x720'.",
        },
        quality: {
            type: Type.STRING,
            description: "The suggested quality. Must be one of 'Low', 'Medium', or 'High'.",
            enum: ['Low', 'Medium', 'High'],
        },
        startTime: {
            type: Type.NUMBER,
            description: "The suggested start time for trimming in seconds. Default to 0 if no trimming is needed.",
        },
        endTime: {
            type: Type.NUMBER,
            description: "The suggested end time for trimming in seconds. Default to the full video duration if no trimming is needed.",
        },
    },
    required: ["resolution", "quality", "startTime", "endTime"],
};

export const getAiSuggestions = async (metadata: VideoMetadata, goal: string): Promise<AiSuggestion> => {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured.");
  }

  const prompt = `
    Analyze the following video metadata and user goal to suggest optimal compression settings.
    - Original Resolution: ${metadata.width}x${metadata.height}
    - Original Duration: ${metadata.duration.toFixed(2)} seconds
    - Original File Size: ${(metadata.size / 1024 / 1024).toFixed(2)} MB
    - User Goal: "${goal}"

    Consider the user's goal carefully. For example:
    - "Email attachment" should be very small, with low resolution (like 480p) and low quality.
    - "Social media story" should be portrait aspect ratio friendly (if possible) or a standard resolution like 720p, medium quality, and maybe trimmed to be shorter (e.g., 60 seconds).
    - "Archiving" should probably keep the original resolution and have high quality.
    - "A quick preview" might suggest trimming the video to the first 10-15 seconds.

    Your response must be a valid JSON object matching the provided schema. The suggested resolution should not be higher than the original. The suggested end time should not be greater than the original duration.
  `;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: suggestionSchema,
      },
    });

    const jsonText = response.text.trim();
    const suggestion = JSON.parse(jsonText);
    
    // Validate the response
    if (
        typeof suggestion.resolution === 'string' &&
        ['Low', 'Medium', 'High'].includes(suggestion.quality) &&
        typeof suggestion.startTime === 'number' &&
        typeof suggestion.endTime === 'number'
    ) {
        // Clamp values to be safe
        suggestion.startTime = Math.max(0, suggestion.startTime);
        suggestion.endTime = Math.min(metadata.duration, suggestion.endTime);
        if(suggestion.startTime >= suggestion.endTime) {
            suggestion.startTime = 0;
            suggestion.endTime = metadata.duration;
        }
        return suggestion as AiSuggestion;
    } else {
        throw new Error("AI response did not match the required format.");
    }
  } catch (error) {
    console.error("Error fetching AI suggestions:", error);
    throw new Error("Could not get a valid suggestion from the AI. Please try a different prompt.");
  }
};
