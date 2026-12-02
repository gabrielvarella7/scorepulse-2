import { prisma } from "@/lib/prisma";
import type { NivelEscolaridade } from "@prisma/client";
import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";

const BASE =
  process.env.API_DAS_QUESTOES_BASE_URL?.trim() ||
  "https://api.apidasquestoes.com.br/api/v1";

const MAX_SIZE = 50;

type Ref = { id: number; nome: string };
type MateriaApi = Ref & { topics?: Ref[] };

type ApiQuestao = {
  id: number | string;
  enunciado?: string;
  ano?: number | null;
  nivel?: string | null;
  nomeProva?: string | null;
  certoOuErrado?: boolean;
  textoBase?: { texto?: string | null } | null;
  banca?: Ref | { id?: number; nome?: string; label?: string } | string | null;
  materia?: { id?: number; nome?: string; label?: string } | null;
  topico?: { id?: number; nome?: string; label?: string } | null;
  options?: { key?: string; letra?: string; text?: string; texto?: string }[];
};

type ListaResposta = {
  content?: ApiQuestao[];
  totalElements?: number;
};

function getApiKey(): string | null {
  const key = process.env.API_DAS_QUESTOES_API_KEY?.trim();
  return key || null;
}

export function hasApiDasQuestoesKey(): boolean {
  return Boolean(getApiKey());
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeNome(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function nomesParecidos(a: string, b: string): boolean {
  const na = normalizeNome(a);
  const nb = normalizeNome(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const tokensA = new Set(na.split(" ").filter((t) => t.length > 2));
  const tokensB = new Set(nb.split(" ").filter((t) => t.length > 2));
  if (tokensA.size === 0 || tokensB.size === 0) return false;
  let overlap = 0;
  for (const t of tokensA) if (tokensB.has(t)) overlap += 1;
  return overlap >= 1 && overlap / Math.min(tokensA.size, tokensB.size) >= 0.5;
}

function mapNivel(nivel?: string | null): NivelEscolaridade {
  const n = (nivel ?? "").toUpperCase();
  if (n.includes("MEDIO") || n.includes("MÉDIO")) return "MEDIO";
  return "SUPERIOR";
}

function asRef(raw: unknown): Ref | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as { id?: number; nome?: string; label?: string };
  if (typeof o.id !== "number") return null;
  const nome = o.label ?? o.nome;
  if (!nome) return null;
  return { id: o.id, nome };
}

function asRefList(data: unknown): Ref[] {
  const arr = Array.isArray(data)
    ? data
    : Array.isArray((data as { content?: unknown })?.content)
      ? ((data as { content: unknown[] }).content)
      : [];
  return arr.map(asRef).filter((r): r is Ref => Boolean(r));
}

function asMaterias(data: unknown): MateriaApi[] {
  const arr = Array.isArray(data) ? data : [];
  const out: MateriaApi[] = [];
  for (const raw of arr) {
    const base = asRef(raw);
    if (!base) continue;
    const topicsRaw = (raw as { topics?: unknown }).topics;
    const topics = Array.isArray(topicsRaw)
      ? topicsRaw.map(asRef).filter((t): t is Ref => Boolean(t))
      : [];
    out.push({ ...base, topics });
  }
  return out;
}

async function apiGet<T>(path: string, auth = true): Promise<T> {
  const headers: HeadersInit = { Accept: "application/json" };
  if (auth) {
    const key = getApiKey();
    if (!key) throw new Error("API_DAS_QUESTOES_API_KEY ausente");
    headers["x-api-key"] = key;
  }
  const res = await fetch(`${BASE}${path}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `API das Questões ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }
  return (await res.json()) as T;
}

let bancasCache: Ref[] | null = null;
let materiasCache: MateriaApi[] | null = null;

async function listBancas(): Promise<Ref[]> {
  if (bancasCache) return bancasCache;
  try {
    const data = await apiGet<unknown>("/bancas/em-uso", false);
    bancasCache = asRefList(data);
    if (bancasCache.length) return bancasCache;
  } catch {
    // fallback catalog
  }
  const data = await apiGet<unknown>("/bancas", false);
  bancasCache = asRefList(data);
  return bancasCache;
}

async function listMaterias(): Promise<MateriaApi[]> {
  if (materiasCache) return materiasCache;
  const data = await apiGet<unknown>("/materias", false);
  materiasCache = asMaterias(data);
  return materiasCache;
}

function melhorMatch(itens: Ref[], nome: string): Ref | undefined {
  const exact = itens.find((i) => normalizeNome(i.nome) === normalizeNome(nome));
  if (exact) return exact;
  const ranked = itens
    .map((i) => {
      const a = normalizeNome(i.nome);
      const b = normalizeNome(nome);
      if (!nomesParecidos(i.nome, nome)) return null;
      const score =
        (a.includes(b) || b.includes(a) ? 2 : 0) +
        a.split(" ").filter((t) => b.split(" ").includes(t) && t.length > 2)
          .length;
      return { i, score };
    })
    .filter(Boolean) as { i: Ref; score: number }[];
  ranked.sort((x, y) => y.score - x.score);
  return ranked[0]?.i;
}

async function resolveBancaId(bancaNome?: string): Promise<number | undefined> {
  if (!bancaNome?.trim()) return undefined;
  const bancas = await listBancas();
  return melhorMatch(bancas, bancaNome)?.id;
}

async function resolveMateriaTopico(opts: {
  assuntoId?: string;
  materiaNome?: string;
  assuntoNome?: string;
  topicoNome?: string;
}): Promise<{ materiaId?: number; topicoId?: number; materia?: string; topico?: string }> {
  const materias = await listMaterias();

  let materiaNome = opts.materiaNome?.trim();
  let assuntoNome = opts.assuntoNome?.trim();
  let topicoNome = opts.topicoNome?.trim();

  if (opts.assuntoId) {
    const assunto = await prisma.assunto.findUnique({
      where: { id: opts.assuntoId },
      include: { topico: { include: { materia: true } } },
    });
    if (assunto) {
      materiaNome = materiaNome || assunto.topico.materia.nome;
      topicoNome = topicoNome || assunto.topico.nome;
      assuntoNome = assuntoNome || assunto.nome;
    }
  }

  if (!materiaNome && !assuntoNome && !topicoNome) return {};

  const materia =
    (materiaNome ? melhorMatch(materias, materiaNome) : undefined) ||
    (assuntoNome ? melhorMatch(materias, assuntoNome) : undefined) ||
    (topicoNome ? melhorMatch(materias, topicoNome) : undefined);

  if (!materia) {
    return { materia: materiaNome, topico: assuntoNome || topicoNome };
  }

  const materiaFull =
    materias.find((m) => m.id === materia.id) ??
    ({ ...materia, topics: [] } satisfies MateriaApi);
  const topics: Ref[] = materiaFull.topics ?? [];
  const topico =
    (assuntoNome ? melhorMatch(topics, assuntoNome) : undefined) ||
    (topicoNome ? melhorMatch(topics, topicoNome) : undefined);

  return {
    materiaId: materia.id,
    topicoId: topico?.id,
    materia: materia.nome,
    topico: topico?.nome ?? assuntoNome ?? topicoNome,
  };
}

function mapQuestao(q: ApiQuestao): QuestaoDTO {
  const bancaRef = typeof q.banca === "string" ? null : asRef(q.banca);
  const bancaNome =
    typeof q.banca === "string"
      ? q.banca
      : (bancaRef?.nome ?? "—");
  const materia = asRef(q.materia);
  const topico = asRef(q.topico);
  const textoAssociado = q.textoBase?.texto
    ? stripHtml(q.textoBase.texto)
    : null;

  const alternativas = (q.options ?? []).map((o) => {
    const letra = String(o.key ?? o.letra ?? "")
      .trim()
      .toUpperCase();
    return {
      letra,
      texto: stripHtml(o.text ?? o.texto ?? ""),
    };
  });

  return {
    id: String(q.id),
    enunciado: stripHtml(q.enunciado ?? ""),
    banca: bancaNome,
    nivel: mapNivel(q.nivel),
    ano: typeof q.ano === "number" ? q.ano : null,
    gabarito: "",
    explicacao: null,
    alternativas,
    fonte: "api",
    materia: materia?.nome ?? null,
    topico: topico?.nome ?? null,
    nomeProva: q.nomeProva ?? null,
    textoAssociado,
  };
}

export async function buscarGabaritoApi(
  questaoId: string,
): Promise<{ resposta: string; anulada: boolean } | null> {
  if (!getApiKey()) return null;
  const res = await fetch(
    `${BASE}/questoes/${encodeURIComponent(questaoId)}/gabarito`,
    {
      headers: {
        Accept: "application/json",
        "x-api-key": getApiKey()!,
      },
      cache: "no-store",
    },
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Gabarito ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }
  const json = (await res.json()) as {
    resposta?: string;
    anulada?: boolean;
  };
  return {
    resposta: String(json.resposta ?? "")
      .trim()
      .toUpperCase(),
    anulada: Boolean(json.anulada),
  };
}

export class ApiDasQuestoesProvider implements QuestionProvider {
  async buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]> {
    if (!getApiKey()) return [];

    const size = Math.min(Math.max(filtro.limit ?? 10, 1), MAX_SIZE);
    const params = new URLSearchParams({
      page: "0",
      size: String(size),
    });

    if (filtro.nivel) params.set("nivel", filtro.nivel);
    if (filtro.ano) params.set("ano", filtro.ano);

    try {
      const bancaId = await resolveBancaId(filtro.banca);
      if (bancaId != null) params.set("bancaId", String(bancaId));

      const resolved = await resolveMateriaTopico({
        assuntoId: filtro.assuntoId,
        materiaNome: filtro.materia,
        assuntoNome: filtro.assunto,
        topicoNome: filtro.topico,
      });
      if (resolved.materiaId != null) {
        params.set("materiaId", String(resolved.materiaId));
      }
      if (resolved.topicoId != null) {
        params.set("topicoId", String(resolved.topicoId));
      }
    } catch {
      // best-effort filters
    }

    const data = await apiGet<ListaResposta>(`/questoes?${params.toString()}`);
    return (data.content ?? []).map(mapQuestao);
  }
}
