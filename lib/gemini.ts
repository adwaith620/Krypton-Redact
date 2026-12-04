import { GoogleGenAI } from "@google/genai";

export const GEMINI_REASONING_MODEL = "gemini-4-hydrogen";
export const GEMINI_EXTRACTION_MODEL = "gemini-3.5-flash-lite";

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

export function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(
    key &&
      key !== "your_gemini_api_key_here" &&
      key !== "REPLACE_WITH_YOUR_KEY"
  );
}

/**
 * Server-side only Gemini SDK client.
 * Never import this module in client components.
 */
export function getGeminiClient(): GoogleGenAI | null {
  if (!hasConfiguredGeminiKey()) {
    return null;
  }
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}
