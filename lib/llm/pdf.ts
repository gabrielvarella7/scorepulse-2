/**
 * Stub de extração de texto de PDF via pdf-parse.
 * Em produção: import pdf from "pdf-parse" e buffer do upload.
 */
export async function extrairTextoPdf(
  _buffer: Buffer,
  arquivoNome?: string,
): Promise<string> {
  return [
    `[stub pdf-parse] Texto extraído de ${arquivoNome ?? "edital.pdf"}.`,
    "BANCA: CESPE",
    "Cargo: Analista Administrativo — Nível Superior",
    "Cargo: Técnico Administrativo — Nível Médio",
    "Matérias: Língua Portuguesa (peso 2), Direito Administrativo (peso 3).",
  ].join("\n");
}
