import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function getGeminiModel() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const modelId = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

  if (!apiKey) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY não configurada. Copie .env.example para .env.",
    );
  }

  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelId);
}
