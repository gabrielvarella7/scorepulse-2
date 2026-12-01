import { getGeminiModel, getGeminiModelId } from "./gemini";
import { getOpenAIModel, getOpenAIModelId } from "./openai";
import { extrairTextoPdfOpcional } from "./pdf";

export type LlmProvider = "openai" | "gemini";

/** Default is OpenAI — Gemini remains available via LLM_PROVIDER=gemini. */
export function getLlmProvider(): LlmProvider {
  const raw = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (raw === "gemini" || raw === "google") return "gemini";
  return "openai";
}

export function getLlmModelId(): string {
  return getLlmProvider() === "gemini"
    ? getGeminiModelId()
    : getOpenAIModelId();
}

export function getLlmDisplayName(): string {
  const provider = getLlmProvider();
  const model = getLlmModelId();
  return provider === "gemini" ? `Gemini (${model})` : `OpenAI (${model})`;
}

export function getLlmModel() {
  return getLlmProvider() === "gemini" ? getGeminiModel() : getOpenAIModel();
}

/** PDF file part for multimodal generateObject (OpenAI gpt-4o / Gemini). */
export function pdfFilePart(
  pdfBytes: Uint8Array | Buffer,
  filename = "edital.pdf",
) {
  return {
    type: "file" as const,
    data: pdfBytes instanceof Buffer ? pdfBytes : Buffer.from(pdfBytes),
    mediaType: "application/pdf" as const,
    filename,
  };
}

export type UserContentPart =
  | { type: "text"; text: string }
  | ReturnType<typeof pdfFilePart>;

/**
 * Prefer PDF bytes (OpenAI gpt-4o / Gemini). Set LLM_PDF_MODE=text to force
 * pdf-parse text extraction instead.
 */
export async function buildEditalUserContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<UserContentPart[]> {
  const forceText = process.env.LLM_PDF_MODE?.trim().toLowerCase() === "text";
  if (!forceText) {
    return [
      { type: "text", text: prompt },
      pdfFilePart(pdfBytes, arquivoNome ?? "edital.pdf"),
    ];
  }

  const extracted = await extrairTextoPdfOpcional(
    Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes),
    arquivoNome,
  );
  if (!extracted) {
    throw new Error(
      "Não foi possível extrair texto do PDF (LLM_PDF_MODE=text). Envie um PDF com texto selecionável.",
    );
  }
  return [
    {
      type: "text",
      text: `${prompt}\n\n--- Conteúdo extraído do PDF ---\n${extracted}`,
    },
  ];
}

/** If PDF file parts fail, retry once with extracted text. */
export function shouldFallbackToPdfText(err: unknown): boolean {
  if (process.env.LLM_PDF_MODE?.trim().toLowerCase() === "text") return false;
  const msg = err instanceof Error ? err.message : String(err);
  return /UnsupportedFunctionality|file part|media type|application\/pdf|pdf.*(not|un)supported|invalid_image|input_file/i.test(
    msg,
  );
}

export async function buildEditalTextFallbackContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<UserContentPart[]> {
  const extracted = await extrairTextoPdfOpcional(
    Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes),
    arquivoNome,
  );
  if (!extracted) {
    throw new Error(
      "O modelo rejeitou o PDF e a extração de texto também falhou. Tente outro arquivo ou LLM_PDF_MODE=text com um PDF textual.",
    );
  }
  return [
    {
      type: "text",
      text: `${prompt}\n\n--- Conteúdo extraído do PDF (fallback) ---\n${extracted}`,
    },
  ];
}

export function isInvalidLlmApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API key not valid|API_KEY_INVALID|Incorrect API key|invalid_api_key|invalid x-api-key/i.test(
    msg,
  );
}

export function missingLlmKeyHint(): string {
  return getLlmProvider() === "gemini"
    ? "GOOGLE_GENERATIVE_AI_API_KEY"
    : "OPENAI_API_KEY";
}
