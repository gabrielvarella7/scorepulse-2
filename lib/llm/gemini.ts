import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function getGeminiModelId() {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
}

/**
 * AI Studio historically issued `AIza…` keys; newer keys may start with `AQ.A…`.
 * Both are treated as valid shape — do not reject non-AIza prefixes.
 */
export function looksLikeGeminiApiKey(apiKey: string): boolean {
  const key = apiKey.trim();
  if (!key || /\s/.test(key)) return false;
  return /^AIza/.test(key) || /^AQ\.A/.test(key);
}

export function getGeminiModel() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const modelId = getGeminiModelId();

  if (!apiKey) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY não configurada. Copie .env.example para .env e defina a chave Gemini (LLM_PROVIDER=gemini).",
    );
  }

  // Shape hint only — never block AQ.A / unknown-but-nonempty keys here.
  if (!looksLikeGeminiApiKey(apiKey)) {
    console.warn(
      "[gemini] GOOGLE_GENERATIVE_AI_API_KEY não parece AIza… nem AQ.A…; tentando mesmo assim.",
    );
  }

  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelId);
}

/** Mensagem amigável quando o AI SDK reporta chave inválida (Gemini). */
export function isInvalidGeminiApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API key not valid|API_KEY_INVALID/i.test(msg);
}
