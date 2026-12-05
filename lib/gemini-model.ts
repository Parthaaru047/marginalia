/** Single source of truth for the Gemini model used across all routes. */
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash-lite';

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}
