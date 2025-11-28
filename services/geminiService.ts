import { GoogleGenAI } from "@google/genai";
import { GenerationOptions } from "../types";

/**
 * Checks if the user has selected a paid API key via the specialized UI.
 */
export const checkApiKeyAvailability = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    return await window.aistudio.hasSelectedApiKey();
  }
  return false;
};

/**
 * Opens the API key selection dialog.
 */
export const promptApiKeySelection = async (): Promise<void> => {
  if (window.aistudio && window.aistudio.openSelectKey) {
    await window.aistudio.openSelectKey();
  }
};

/**
 * Generates the sticker pack using Gemini 3 Pro Image Preview.
 */
export const generateStickerPack = async (imageBase64: string, options: GenerationOptions): Promise<string> => {
  // IMPORTANT: Create the instance immediately before the call to ensure 
  // the environment variable process.env.API_KEY is up to date after selection.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Remove the data URL prefix if present to get raw base64
  const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
  const mimeTypeMatch = imageBase64.match(/^data:(image\/[a-zA-Z]+);base64,/);
  const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png';

  const { customText, headwear, clothing } = options;

  // specific instructions for appearance changes with strong identity enforcement
  const appearancePrompt = `
    Appearance Modification Instructions:
    - Headwear: ${headwear === 'Original' ? 'Keep original headwear from photo (if any).' : `REPLACE headwear with: ${headwear}.`}
    - Clothing: ${clothing === 'Original' ? 'Keep original clothing from photo.' : `REPLACE outfit with: ${clothing}.`}
    
    *** CRITICAL INSTRUCTION FOR IDENTITY PRESERVATION ***
    You MUST preserve the facial identity of the person in the source image.
    - Even if the clothing or hat changes, the FACE (eyes, nose, mouth, facial hair, glasses, face shape, skin tone) MUST remain instantly recognizable as the person in the uploaded photo.
    - Do NOT generate a generic cartoon avatar. It must look like a caricature of THIS SPECIFIC PERSON.
    - If the person wears glasses in the photo, KEEP the glasses.
    - Maintain the hairstyle as much as possible unless fully covered by the new headwear.
    - Think of this as the REAL person from the photo doing a "cosplay" in the new outfit.
  `;

  // specific text instructions
  const textPrompt = customText 
    ? `Specific Text Requirements: The user has requested these specific phrases to be written in handwritten Simplified Chinese (简体中文) on some of the stickers: "${customText}". Distribute these phrases naturally across relevant emotions. For the remaining stickers, use standard matching chat expressions.`
    : `Text Requirements: Incorporate handwritten Simplified Chinese text (简体中文) into each sticker that perfectly matches the emotion (e.g., "收到", "哈哈", "呜呜", "生气", "???", "爱你", "加油", "谢谢").`;

  const prompt = `
    Create a high-quality sticker sheet layout (4 rows x 6 columns) containing 24 distinct Q-version (Chibi) style character emojis based on the person in the input image.
    
    STEP 1: IDENTITY ANALYSIS
    - Look closely at the source image. Identify unique facial features (eye shape, eyebrows, nose, mouth, jawline, hairstyle, glasses, facial hair).
    - These features MUST be preserved in the caricature. The resulting character must be instantly recognizable as the subject.

    STEP 2: STYLIZATION & MODIFICATION
    - Style: Cute, colorful, hand-drawn "WeChat Sticker" (or Line sticker) aesthetic. Thick outlines, vector-like.
    - Do NOT simply copy/crop the photo. Create an artistic, semi-flat illustration.
    ${appearancePrompt}
    
    STEP 3: CONTENT & LAYOUT
    1. Generate a 4x6 grid (24 stickers total).
    2. Each cell must feature the SAME character (with preserved identity) in a DIFFERENT pose/emotion.
    3. MANDATORY EMOTIONS & ACTIONS (Cover these first):
       - Emotions: Happy (开心), Sad/Crying (悲伤), Surprised/Shocked (惊讶), Angry (生气).
       - Actions: Waving Hello (挥手), Nodding Yes (点头), Thinking (思考), Eating (吃惊/吃瓜).
    4. Fill the rest with common chat memes/entertainment interactions (e.g., OK sign, Heart/Love, "No problem", Confused "???", Sleeping, Celebrating, Cool sunglasses).
    5. ${textPrompt}
    6. Ensure text is legible, placed near the character without obscuring the face, and uses a casual "handwritten" font style.
    
    Technical:
    - Background: Solid white or subtle solid color for the sheet background to make stickers pop.
    - Output: A single high-resolution image containing the grid.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: "4K", // High resolution for the grid
        },
      },
    });

    // Parse response to find image part
    for (const candidate of response.candidates || []) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data found in response.");
  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    
    const errorMessage = error.message || JSON.stringify(error);

    // Handle the specific "Requested entity was not found" error for API keys
    if (errorMessage.includes("Requested entity was not found")) {
        throw new Error("API_KEY_NOT_FOUND");
    }

    // Handle Quota/Billing errors (429 Resource Exhausted)
    // The Gemini 3 Pro model has 0 quota for free tier, so this error implies billing is needed.
    if (
        errorMessage.includes("429") || 
        errorMessage.includes("quota") || 
        errorMessage.includes("RESOURCE_EXHAUSTED") ||
        (error.response && error.response.status === 429)
    ) {
        throw new Error("BILLING_REQUIRED");
    }

    throw error;
  }
};