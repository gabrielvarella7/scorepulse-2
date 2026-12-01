import { generateObject } from "ai";
import {
  buildTextUserContent,
  buildTriagemUserContent,
  getLlmModel,
  hasUsablePdfText,
  isContextWindowError,
  shouldFallbackToPdfText,
} from "./provider";
import {
  chunkTextoTriagem,
  montarTrechoTriagem,
  triagemMaxChars,
  type PdfExtract,
} from "./pdf";
import {
  TriagemResultSchema,
  normalizeTriagem,
  type TriagemResult,
} from "./schemas";

const TRIAGEM_PROMPT = `Você é especialista em concursos públicos brasileiros.
Analise o edital (trecho de texto ou PDF anexo) e extraia a triagem estruturada.

Regras:
- Identifique a banca organizadora (CESPE/Cebraspe, FCC, FGV, VUNESP, IBFC, etc.).
- Liste TODOS os cargos com escolaridade MEDIO ou SUPERIOR.
- Para cada cargo, liste as matérias/disciplinas da prova objetiva (ou discursiva se for o caso principal), com peso e quantidade de questões quando o edital informar.
- Se o peso não estiver explícito, use 1.
- Se a quantidade de questões não estiver explícita, use null.
- Ignore anexos irrelevantes (cronogramas, taxas) que não listem conteúdo programático.
- Responda apenas com o objeto JSON do schema.`;

const TRIAGEM_CHUNK_PROMPT = `${TRIAGEM_PROMPT}

Este é um CHUNK parcial do edital. Extraia o que encontrar neste trecho; cargos incompletos ainda devem ser listados.`;

function mergeTriagens(parts: TriagemResult[]): TriagemResult {
  const banca =
    parts.map((p) => p.banca).find((b) => b && b.trim()) ?? null;
  const titulo =
    parts.map((p) => p.titulo).find((t) => t && t.trim()) ?? null;
  const byCargo = new Map<string, TriagemResult["cargos"][number]>();

  for (const part of parts) {
    for (const cargo of part.cargos) {
      const key = cargo.nome.trim().toLowerCase();
      const existing = byCargo.get(key);
      if (!existing) {
        byCargo.set(key, { ...cargo, materias: [...cargo.materias] });
        continue;
      }
      const matMap = new Map(
        existing.materias.map((m) => [m.nome.trim().toLowerCase(), m]),
      );
      for (const m of cargo.materias) {
        const mk = m.nome.trim().toLowerCase();
        if (!matMap.has(mk)) matMap.set(mk, m);
      }
      byCargo.set(key, {
        nome: existing.nome,
        nivel: existing.nivel,
        materias: [...matMap.values()],
      });
    }
  }

  return { banca, titulo, cargos: [...byCargo.values()] };
}

async function generateTriagem(
  content: Awaited<ReturnType<typeof buildTriagemUserContent>>["content"],
  schemaDescription: string,
): Promise<TriagemResult> {
  const model = getLlmModel();
  const { object } = await generateObject({
    model,
    schema: TriagemResultSchema,
    schemaName: "TriagemEdital",
    schemaDescription,
    messages: [{ role: "user", content }],
  });
  return TriagemResultSchema.parse(object) as TriagemResult;
}

async function triarComChunks(extract: PdfExtract): Promise<TriagemResult> {
  if (!hasUsablePdfText(extract)) {
    return { banca: null, titulo: null, cargos: [] };
  }
  const chunks = chunkTextoTriagem(extract);
  const partials: TriagemResult[] = [];
  for (const chunk of chunks) {
    try {
      partials.push(
        await generateTriagem(
          buildTextUserContent(TRIAGEM_CHUNK_PROMPT, chunk, "Chunk do edital"),
          "Triagem parcial de edital (chunk)",
        ),
      );
    } catch (err) {
      if (!isContextWindowError(err)) throw err;
      const smaller = chunk.slice(0, Math.floor(chunk.length * 0.5));
      partials.push(
        await generateTriagem(
          buildTextUserContent(
            TRIAGEM_CHUNK_PROMPT,
            smaller,
            "Chunk reduzido do edital",
          ),
          "Triagem parcial de edital (chunk reduzido)",
        ),
      );
    }
  }
  return mergeTriagens(partials);
}

/**
 * Etapa 1 — Triagem:
 * - PDF textual: pdf-parse → trechos/chunks
 * - PDF escaneado + Gemini: envia bytes do PDF (LLM_PDF_MODE=auto|pdf)
 */
export async function triarEditalPdf(
  pdfBytes: Uint8Array | Buffer,
  arquivoNome?: string,
): Promise<ReturnType<typeof normalizeTriagem>> {
  const maxChars = triagemMaxChars();
  const { extract, content, usedPdfBytes } = await buildTriagemUserContent(
    TRIAGEM_PROMPT,
    pdfBytes,
    arquivoNome,
    maxChars,
  );

  let parsed: TriagemResult;
  try {
    parsed = await generateTriagem(
      content,
      "Triagem de edital de concurso: banca, cargos e matérias com peso",
    );
  } catch (err) {
    const canTightenText =
      hasUsablePdfText(extract) &&
      (shouldFallbackToPdfText(err) || isContextWindowError(err));

    if (!canTightenText) throw err;

    const tight = montarTrechoTriagem(extract, Math.floor(maxChars * 0.55));
    try {
      parsed = await generateTriagem(
        buildTextUserContent(TRIAGEM_PROMPT, tight, "Trecho reduzido do edital"),
        "Triagem de edital (trecho reduzido)",
      );
    } catch (err2) {
      if (!isContextWindowError(err2)) throw err2;
      parsed = await triarComChunks(extract);
    }
  }

  // Completar via chunks só quando há texto útil e não usamos PDF bytes
  if (
    !usedPdfBytes &&
    hasUsablePdfText(extract) &&
    extract.pageCount > 20 &&
    parsed.cargos.length < 2
  ) {
    parsed = mergeTriagens([parsed, await triarComChunks(extract)]);
  }

  if (!parsed.cargos.length && !usedPdfBytes && hasUsablePdfText(extract)) {
    parsed = await triarComChunks(extract);
  }

  if (!parsed.cargos.length) {
    throw new Error(
      "A triagem não encontrou cargos no PDF. Verifique se o arquivo é um edital válido.",
    );
  }
  return normalizeTriagem(parsed);
}
