import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function getGeminiModelId() {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
}

export function getGeminiModel() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const modelId = getGeminiModelId();

  if (!apiKey) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY não configurada. Copie .env.example para .env e defina a chave Gemini.",
    );
  }

  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelId);
}

/** Mensagem amigável quando o AI SDK reporta chave inválida. */
export function isInvalidGeminiApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API key not valid|API_KEY_INVALID/i.test(msg);
}

/** Parte de arquivo PDF para mensagens multimodais do AI SDK. */
export function pdfFilePart(pdfBytes: Uint8Array | Buffer, filename = "edital.pdf") {
  return {
    type: "file" as const,
    data: pdfBytes instanceof Buffer ? pdfBytes : Buffer.from(pdfBytes),
    mediaType: "application/pdf" as const,
    filename,
  };
}
