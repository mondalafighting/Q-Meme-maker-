export interface StickerGenerationState {
  status: 'idle' | 'checking_key' | 'uploading' | 'generating' | 'success' | 'error';
  errorMessage?: string;
  generatedImageUrl?: string;
  sourceImage?: string; // base64
}

export interface GenerationOptions {
  customText: string;
  headwear: string;
  clothing: string;
}

// Augment window for the AI Studio specific API key handling
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}