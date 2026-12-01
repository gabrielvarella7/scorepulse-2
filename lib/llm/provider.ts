import { getGeminiModel, getGeminiModelId } from "./gemini";
import { getOpenAIModel, getOpenAIModelId } from "./openai";
import {
  extrairTextoPdfDetalhado,
  isContextWindowError,
  montarTrechoCargo,
  montarTrechoTriagem,
  type PdfExtract,
} from "./pdf";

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

/** PDF file part for multimodal generateObject (small PDFs / Gemini). */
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
 * LLM_PDF_MODE:
 * - text (default for openai): pdf-parse excerpts
 * - pdf: send file bytes (only safe for small PDFs / Gemini)
 * - auto: text for openai, pdf for gemini when file is small
 */
export function getPdfMode(): "text" | "pdf" {
  const raw = process.env.LLM_PDF_MODE?.trim().toLowerCase();
  if (raw === "pdf") return "pdf";
  if (raw === "text") return "text";
  // auto
  return getLlmProvider() === "gemini" ? "pdf" : "text";
}

export async function loadPdfExtract(
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<PdfExtract> {
  const buf = Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);
  const extract = await extrairTextoPdfDetalhado(buf, arquivoNome);
  if (!extract) {
    throw new Error(
      "Não foi possível extrair texto do PDF. Envie um PDF com texto selecionável (não só imagem).",
    );
  }
  return extract;
}

export function buildTextUserContent(
  prompt: string,
  excerpt: string,
  label = "Trecho do edital",
): UserContentPart[] {
  return [
    {
      type: "text",
      text: `${prompt}\n\n--- ${label} ---\n${excerpt}`,
    },
  ];
}

export async function buildTriagemUserContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
  maxChars?: number,
): Promise<{ content: UserContentPart[]; extract: PdfExtract }> {
  const extract = await loadPdfExtract(pdfBytes, arquivoNome);
  const mode = getPdfMode();
  const bytes = Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);

  // PDF bytes only for small files in pdf mode (avoid context blow-ups)
  const smallEnough = bytes.length <= 400_000 && extract.pageCount <= 15;
  if (mode === "pdf" && smallEnough) {
    return {
      extract,
      content: [
        { type: "text", text: prompt },
        pdfFilePart(bytes, arquivoNome ?? "edital.pdf"),
      ],
    };
  }

  const excerpt = montarTrechoTriagem(extract, maxChars);
  return {
    extract,
    content: buildTextUserContent(
      prompt,
      excerpt,
      `Trecho do edital (${extract.pageCount} págs.; truncado para triagem)`,
    ),
  };
}

export async function buildEstruturaUserContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  opts: {
    arquivoNome?: string;
    cargoNome: string;
    materias: string[];
    maxChars?: number;
  },
): Promise<UserContentPart[]> {
  const extract = await loadPdfExtract(pdfBytes, opts.arquivoNome);
  const excerpt = montarTrechoCargo(
    extract,
    opts.cargoNome,
    opts.materias,
    opts.maxChars,
  );
  return buildTextUserContent(
    prompt,
    excerpt,
    `Trecho focado no cargo "${opts.cargoNome}"`,
  );
}

/** If PDF file parts fail or context overflows, prefer text excerpts. */
export function shouldFallbackToPdfText(err: unknown): boolean {
  if (getPdfMode() === "text") return false;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    isContextWindowError(err) ||
    /UnsupportedFunctionality|file part|media type|application\/pdf|pdf.*(not|un)supported|invalid_image|input_file/i.test(
      msg,
    )
  );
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

export { isContextWindowError };
