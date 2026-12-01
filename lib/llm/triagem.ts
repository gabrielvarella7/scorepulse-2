import { generateObject } from "ai";
import { getGeminiModel, pdfFilePart } from "./gemini";
import {
  TriagemResultSchema,
  normalizeTriagem,
  type TriagemResult,
} from "./schemas";

const TRIAGEM_PROMPT = `Você é especialista em concursos públicos brasileiros.
Analise o PDF do edital anexo e extraia a triagem estruturada.

Regras:
- Identifique a banca organizadora (CESPE/Cebraspe, FCC, FGV, VUNESP, IBFC, etc.).
- Liste TODOS os cargos com escolaridade MEDIO ou SUPERIOR.
- Para cada cargo, liste as matérias/disciplinas da prova objetiva (ou discursiva se for o caso principal), com peso e quantidade de questões quando o edital informar.
- Se o peso não estiver explícito, use 1.
- Se a quantidade de questões não estiver explícita, use null.
- Ignore anexos irrelevantes (cronogramas, taxas) que não listem conteúdo programático.
- Responda apenas com o objeto JSON do schema.`;

/**
 * Etapa 1 — Triagem: envia o PDF diretamente ao Gemini (bytes inline)
 * e obtém JSON estrito via Structured Outputs / generateObject.
 */
export async function triarEditalPdf(
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<ReturnType<typeof normalizeTriagem>> {
  const model = getGeminiModel();

  const { object } = await generateObject({
    model,
    schema: TriagemResultSchema,
    schemaName: "TriagemEdital",
    schemaDescription:
      "Triagem de edital de concurso: banca, cargos e matérias com peso",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: TRIAGEM_PROMPT },
          pdfFilePart(pdfBytes, arquivoNome ?? "edital.pdf"),
        ],
      },
    ],
  });

  const parsed = TriagemResultSchema.parse(object) as TriagemResult;
  if (!parsed.cargos.length) {
    throw new Error(
      "A triagem não encontrou cargos no PDF. Verifique se o arquivo é um edital válido.",
    );
  }
  return normalizeTriagem(parsed);
}
