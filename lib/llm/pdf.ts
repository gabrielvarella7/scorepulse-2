import { readFile } from "fs/promises";

/**
 * Lê bytes do PDF persistido em disco.
 * A extração semântica é feita pelo Gemini (multimodal), não por pdf-parse.
 */
export async function lerPdfBytes(arquivoPath: string): Promise<Buffer> {
  return readFile(arquivoPath);
}

/**
 * Fallback opcional: extrai texto com pdf-parse apenas para metadados/debug.
 * NÃO é o caminho primário de triagem/estruturação.
 */
export async function extrairTextoPdfOpcional(
  buffer: Buffer,
  arquivoNome?: string,
): Promise<string | null> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const text = result.text?.trim();
    return text || null;
  } catch (err) {
    console.warn(
      `[pdf] falha ao extrair texto opcional de ${arquivoNome ?? "PDF"}:`,
      err,
    );
    return null;
  }
}
