
import { GoogleGenAI } from "@google/genai";

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. Gemini features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const summarizeText = async (text: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API key not configured.");
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Summarize the following text concisely for a quick overview. Use markdown for formatting if appropriate (e.g., bullet points for lists):\n\n---\n${text}`,
    });
    return response.text;
  } catch (error) {
    console.error("Error summarizing text with Gemini:", error);
    throw new Error("Failed to generate summary. Please check your API key and network connection.");
  }
};

export const describeImage = async (base64Image: string, mimeType: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API key not configured.");
  try {
    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType: mimeType,
      },
    };

    const textPart = {
      text: "Describe this image in a single, informative sentence. Be objective and focus on the main subject.",
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });

    return response.text;
  } catch (error) {
    console.error("Error describing image with Gemini:", error);
    throw new Error("Failed to generate image description. Please check your API key and network connection.");
  }
};
