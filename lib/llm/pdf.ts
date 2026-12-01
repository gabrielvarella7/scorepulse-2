import { readFile } from "fs/promises";

export type PdfPageText = {
  num: number;
  text: string;
};

export type PdfExtract = {
  text: string;
  pages: PdfPageText[];
  pageCount: number;
};

/**
 * Lê bytes do PDF persistido em disco.
 */
export async function lerPdfBytes(arquivoPath: string): Promise<Buffer> {
  return readFile(arquivoPath);
}

/**
 * Extrai texto página a página com pdf-parse (caminho primário para OpenAI).
 */
export async function extrairTextoPdfDetalhado(
  buffer: Buffer,
  arquivoNome?: string,
): Promise<PdfExtract | null> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const rawPages = Array.isArray(result.pages) ? result.pages : [];
    const pages: PdfPageText[] = rawPages.map((p, i) => ({
      num: typeof p.num === "number" ? p.num : i + 1,
      text: (p.text ?? "").trim(),
    }));
    const text = (result.text ?? pages.map((p) => p.text).join("\n\n")).trim();
    if (!text) return null;
    return {
      text,
      pages: pages.filter((p) => p.text.length > 0),
      pageCount: pages.length || 1,
    };
  } catch (err) {
    console.warn(
      `[pdf] falha ao extrair texto de ${arquivoNome ?? "PDF"}:`,
      err,
    );
    return null;
  }
}

/** Compat: texto único ou null. */
export async function extrairTextoPdfOpcional(
  buffer: Buffer,
  arquivoNome?: string,
): Promise<string | null> {
  const detailed = await extrairTextoPdfDetalhado(buffer, arquivoNome);
  return detailed?.text ?? null;
}

const TRIAGEM_KEYWORDS = [
  "sumário",
  "sumario",
  "índice",
  "indice",
  "conteúdo programático",
  "conteudo programatico",
  "programa das provas",
  "quadro de vagas",
  "cargos",
  "escolaridade",
  "atribuições",
  "atribuicoes",
  "disciplinas",
  "prova objetiva",
  "conhecimentos específicos",
  "conhecimentos especificos",
  "conhecimentos básicos",
  "conhecimentos basicos",
];

function envInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/** Max chars sent in one LLM request for triagem (approx. safe for gpt-4o). */
export function triagemMaxChars(): number {
  return envInt("LLM_TRIAGEM_MAX_CHARS", 90_000);
}

export function estruturacaoMaxChars(): number {
  return envInt("LLM_ESTRUTURA_MAX_CHARS", 80_000);
}

export function triagemHeadPages(): number {
  return envInt("LLM_TRIAGEM_HEAD_PAGES", 12);
}

function pageMatchesKeywords(text: string): boolean {
  const lower = text.toLowerCase();
  return TRIAGEM_KEYWORDS.some((k) => lower.includes(k));
}

/**
 * Monta trecho de triagem: primeiras páginas + páginas com sumário/cargos/
 * conteúdo programático, truncado ao limite de chars.
 */
export function montarTrechoTriagem(
  extract: PdfExtract,
  maxChars = triagemMaxChars(),
): string {
  const headN = triagemHeadPages();
  const selected = new Map<number, string>();

  for (const p of extract.pages) {
    if (p.num <= headN || pageMatchesKeywords(p.text)) {
      selected.set(p.num, p.text);
    }
  }

  // Se ainda vazio (PDF sem page breaks úteis), usa o texto completo truncado
  if (selected.size === 0) {
    return truncateChars(extract.text, maxChars);
  }

  const ordered = [...selected.entries()].sort((a, b) => a[0] - b[0]);
  const parts: string[] = [];
  let used = 0;
  for (const [num, text] of ordered) {
    const block = `--- Página ${num} ---\n${text}`;
    if (used + block.length + 2 > maxChars) {
      const room = maxChars - used - 40;
      if (room > 500) {
        parts.push(`--- Página ${num} (truncada) ---\n${text.slice(0, room)}`);
      }
      break;
    }
    parts.push(block);
    used += block.length + 2;
  }

  const joined = parts.join("\n\n");
  if (joined.length >= Math.min(maxChars, 8_000)) return joined;

  // Pouco conteúdo das páginas-chave: completa com mais páginas em ordem
  for (const p of extract.pages) {
    if (selected.has(p.num)) continue;
    const block = `--- Página ${p.num} ---\n${p.text}`;
    if (joined.length + block.length + 2 > maxChars) break;
    parts.push(block);
    selected.set(p.num, p.text);
  }
  return truncateChars(parts.join("\n\n"), maxChars);
}

/**
 * Trecho focado no cargo (e matérias) para a etapa de estruturação.
 */
export function montarTrechoCargo(
  extract: PdfExtract,
  cargoNome: string,
  materias: string[] = [],
  maxChars = estruturacaoMaxChars(),
): string {
  const needles = [
    cargoNome,
    ...materias,
    "conteúdo programático",
    "conteudo programatico",
    "conhecimentos específicos",
    "conhecimentos especificos",
  ]
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3);

  const scored = extract.pages.map((p) => {
    const lower = p.text.toLowerCase();
    let score = 0;
    for (const n of needles) {
      if (lower.includes(n)) score += n === cargoNome.toLowerCase() ? 5 : 1;
    }
    return { page: p, score };
  });

  const hits = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  const pick = new Map<number, string>();

  // Sempre inclui cabeçalho (órgão/banca)
  for (const p of extract.pages.slice(0, Math.min(3, extract.pages.length))) {
    pick.set(p.num, p.text);
  }

  for (const h of hits) {
    pick.set(h.page.num, h.page.text);
    // Vizinhos
    const idx = extract.pages.findIndex((p) => p.num === h.page.num);
    if (idx > 0) {
      const prev = extract.pages[idx - 1];
      pick.set(prev.num, prev.text);
    }
    if (idx >= 0 && idx < extract.pages.length - 1) {
      const next = extract.pages[idx + 1];
      pick.set(next.num, next.text);
    }
    const soFar = [...pick.values()].join("").length;
    if (soFar > maxChars) break;
  }

  if (pick.size <= 3 && extract.text.length > 0) {
    // Fallback: janela ao redor da 1ª ocorrência do cargo no texto full
    const full = extract.text;
    const idx = full.toLowerCase().indexOf(cargoNome.toLowerCase());
    if (idx >= 0) {
      const start = Math.max(0, idx - 4_000);
      const end = Math.min(full.length, idx + maxChars - 4_000);
      return truncateChars(full.slice(start, end), maxChars);
    }
    return truncateChars(full, maxChars);
  }

  const ordered = [...pick.entries()].sort((a, b) => a[0] - b[0]);
  const joined = ordered
    .map(([num, text]) => `--- Página ${num} ---\n${text}`)
    .join("\n\n");
  return truncateChars(joined, maxChars);
}

/**
 * Divide o texto da triagem em chunks sobrepostos para merge de JSON.
 */
export function chunkTextoTriagem(
  extract: PdfExtract,
  chunkChars = envInt("LLM_TRIAGEM_CHUNK_CHARS", 70_000),
): string[] {
  const head = montarTrechoTriagem(extract, chunkChars);
  if (extract.text.length <= chunkChars * 1.2) {
    return [head];
  }

  const chunks: string[] = [head];
  let buf = "";
  for (const p of extract.pages) {
    const block = `--- Página ${p.num} ---\n${p.text}\n\n`;
    if (buf.length + block.length > chunkChars && buf.length > 0) {
      chunks.push(buf);
      buf = block;
    } else {
      buf += block;
    }
  }
  if (buf.trim()) chunks.push(buf);

  // Dedup near-identical
  const unique: string[] = [];
  for (const c of chunks) {
    const sig = c.slice(0, 200);
    if (unique.some((u) => u.slice(0, 200) === sig)) continue;
    unique.push(truncateChars(c, chunkChars));
  }
  return unique.slice(0, envInt("LLM_TRIAGEM_MAX_CHUNKS", 4));
}

export function truncateChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[... texto truncado ...]`;
}

export function isContextWindowError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /context window|maximum context|too many tokens|context_length_exceeded|input.*too long/i.test(
    msg,
  );
}
