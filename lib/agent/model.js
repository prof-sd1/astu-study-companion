import {
  ChatGoogleGenerativeAI,
} from "@langchain/google-genai";

export const AGENT_MODEL = "gemini-3.5-flash-lite";

export function createAgentModel() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("Gemini API configuration is missing.");
  }

  return new ChatGoogleGenerativeAI({
    apiKey,
    model: AGENT_MODEL,
    temperature: 0.2,
    maxOutputTokens: 4096,
    maxRetries: 2,
  });
}
