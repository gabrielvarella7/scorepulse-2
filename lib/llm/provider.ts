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
export type PdfMode = "text" | "pdf" | "auto";

/** Minimum extracted chars to treat a PDF as textual (not scanned). */
const MIN_USABLE_TEXT_CHARS = 200;

/** Default is Gemini — OpenAI remains available via LLM_PROVIDER=openai. */
export function getLlmProvider(): LlmProvider {
  const raw = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (raw === "openai") return "openai";
  return "gemini";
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

/** PDF file part for multimodal generateObject (Gemini / small OpenAI PDFs). */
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
 * - auto (default for Gemini): text when extractable; PDF bytes if scanned/empty
 * - text: always pdf-parse excerpts (fails on image-only PDFs)
 * - pdf: always send file bytes (Gemini; OpenAI only if small)
 */
export function getPdfMode(): PdfMode {
  const raw = process.env.LLM_PDF_MODE?.trim().toLowerCase();
  if (raw === "pdf" || raw === "text" || raw === "auto") return raw;
  // unset: Gemini → auto (handles scanned); OpenAI → text (chunking)
  return getLlmProvider() === "gemini" ? "auto" : "text";
}

export function emptyPdfExtract(): PdfExtract {
  return { text: "", pages: [], pageCount: 0 };
}

export function hasUsablePdfText(extract: PdfExtract | null): boolean {
  return !!extract && extract.text.trim().length >= MIN_USABLE_TEXT_CHARS;
}

export async function tryLoadPdfExtract(
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<PdfExtract | null> {
  const buf = Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);
  return extrairTextoPdfDetalhado(buf, arquivoNome);
}

/** @deprecated prefer tryLoadPdfExtract — kept for callers that require text. */
export async function loadPdfExtract(
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<PdfExtract> {
  const extract = await tryLoadPdfExtract(pdfBytes, arquivoNome);
  if (!hasUsablePdfText(extract)) {
    throw new Error(
      "Não foi possível extrair texto do PDF. Envie um PDF com texto selecionável (não só imagem), ou use LLM_PROVIDER=gemini com LLM_PDF_MODE=auto|pdf.",
    );
  }
  return extract!;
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

export function buildPdfBytesUserContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): UserContentPart[] {
  return [
    { type: "text", text: prompt },
    pdfFilePart(pdfBytes, arquivoNome ?? "edital.pdf"),
  ];
}

function shouldSendPdfBytes(opts: {
  mode: PdfMode;
  usableText: boolean;
  byteLength: number;
}): boolean {
  const { mode, usableText, byteLength } = opts;
  const provider = getLlmProvider();

  if (mode === "text") return false;

  if (mode === "pdf") {
    if (provider === "gemini") return true;
    // OpenAI: only if reasonably small
    return byteLength <= 400_000;
  }

  // auto: prefer text when usable; PDF bytes for Gemini when scanned/empty
  if (usableText) return false;
  return provider === "gemini";
}

export async function buildTriagemUserContent(
  prompt: string,
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
  maxChars?: number,
): Promise<{
  content: UserContentPart[];
  extract: PdfExtract;
  usedPdfBytes: boolean;
}> {
  const mode = getPdfMode();
  const bytes = Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);
  const extract = (await tryLoadPdfExtract(bytes, arquivoNome)) ?? emptyPdfExtract();
  const usableText = hasUsablePdfText(extract);

  if (
    shouldSendPdfBytes({
      mode,
      usableText,
      byteLength: bytes.length,
    })
  ) {
    return {
      extract,
      usedPdfBytes: true,
      content: buildPdfBytesUserContent(prompt, bytes, arquivoNome),
    };
  }

  if (!usableText) {
    throw new Error(
      "Não foi possível extrair texto do PDF (provável PDF escaneado/imagem). Com Gemini, use LLM_PDF_MODE=auto ou pdf e reinicie o npm run dev.",
    );
  }

  const excerpt = montarTrechoTriagem(extract, maxChars);
  return {
    extract,
    usedPdfBytes: false,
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
  const mode = getPdfMode();
  const bytes = Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);
  const extract = (await tryLoadPdfExtract(bytes, opts.arquivoNome)) ?? emptyPdfExtract();
  const usableText = hasUsablePdfText(extract);

  if (
    shouldSendPdfBytes({
      mode,
      usableText,
      byteLength: bytes.length,
    })
  ) {
    return buildPdfBytesUserContent(prompt, bytes, opts.arquivoNome);
  }

  if (!usableText) {
    throw new Error(
      "Não foi possível extrair texto do PDF para estruturação. Com Gemini, use LLM_PDF_MODE=auto ou pdf.",
    );
  }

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

/** If PDF file parts fail or context overflows, prefer text excerpts when available. */
export function shouldFallbackToPdfText(err: unknown): boolean {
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
