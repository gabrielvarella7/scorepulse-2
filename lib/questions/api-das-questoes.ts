import { prisma } from "@/lib/prisma";
import type { NivelEscolaridade } from "@prisma/client";
import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";

const BASE =
  process.env.API_DAS_QUESTOES_BASE_URL?.trim() ||
  "https://api.apidasquestoes.com.br/api/v1";

const MAX_SIZE = 50;

type Ref = { id: number; nome: string };

type ApiQuestao = {
  id: number | string;
  enunciado?: string;
  ano?: number | null;
  nivel?: string | null;
  certoOuErrado?: boolean;
  textoBase?: { texto?: string | null } | null;
  banca?: Ref | string | null;
  materia?: Ref | null;
  topico?: Ref | null;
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
  // CESPE ↔ CEBRASPE / CESPE / CEBRASPE
  const tokensA = new Set(na.split(" ").filter(Boolean));
  const tokensB = new Set(nb.split(" ").filter(Boolean));
  let overlap = 0;
  for (const t of tokensA) if (tokensB.has(t)) overlap += 1;
  return overlap >= 1 && (overlap / Math.min(tokensA.size, tokensB.size) >= 0.5);
}

function mapNivel(nivel?: string | null): NivelEscolaridade {
  const n = (nivel ?? "").toUpperCase();
  if (n.includes("MEDIO") || n.includes("MÉDIO") || n === "MEDIO") return "MEDIO";
  return "SUPERIOR";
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
let materiasCache: Ref[] | null = null;

async function listBancas(): Promise<Ref[]> {
  if (bancasCache) return bancasCache;
  const data = await apiGet<Ref[] | { content?: Ref[] }>("/bancas", false);
  bancasCache = Array.isArray(data) ? data : (data.content ?? []);
  return bancasCache;
}

async function listMaterias(): Promise<Ref[]> {
  if (materiasCache) return materiasCache;
  const data = await apiGet<Ref[] | { content?: Ref[] }>("/materias", false);
  materiasCache = Array.isArray(data) ? data : (data.content ?? []);
  return materiasCache;
}

async function resolveBancaId(bancaNome?: string): Promise<number | undefined> {
  if (!bancaNome?.trim()) return undefined;
  const bancas = await listBancas();
  const hit = bancas.find((b) => nomesParecidos(b.nome, bancaNome));
  return hit?.id;
}

async function resolveMateriaTopicoFromAssunto(
  assuntoId?: string,
): Promise<{ materiaId?: number; topicoId?: number }> {
  if (!assuntoId) return {};
  const assunto = await prisma.assunto.findUnique({
    where: { id: assuntoId },
    include: { topico: { include: { materia: true } } },
  });
  if (!assunto) return {};

  const materias = await listMaterias();
  const materiaLocal = assunto.topico.materia.nome;
  const materia = materias.find((m) => nomesParecidos(m.nome, materiaLocal));
  if (!materia) {
    // fallback: try matching by assunto/tópico name against matérias
    const byAssunto = materias.find(
      (m) =>
        nomesParecidos(m.nome, assunto.nome) ||
        nomesParecidos(m.nome, assunto.topico.nome),
    );
    if (!byAssunto) return {};
    return { materiaId: byAssunto.id };
  }

  try {
    const topicos = await apiGet<Ref[] | { content?: Ref[] }>(
      `/materias/${materia.id}/topicos`,
      false,
    );
    const list = Array.isArray(topicos) ? topicos : (topicos.content ?? []);
    const topico =
      list.find((t) => nomesParecidos(t.nome, assunto.nome)) ||
      list.find((t) => nomesParecidos(t.nome, assunto.topico.nome));
    return { materiaId: materia.id, topicoId: topico?.id };
  } catch {
    return { materiaId: materia.id };
  }
}

function mapQuestao(q: ApiQuestao): QuestaoDTO {
  const bancaNome =
    typeof q.banca === "string" ? q.banca : (q.banca?.nome ?? "—");
  const apoio = q.textoBase?.texto ? stripHtml(q.textoBase.texto) : "";
  const enunciadoRaw = stripHtml(q.enunciado ?? "");
  const enunciado = apoio ? `${apoio}\n\n${enunciadoRaw}` : enunciadoRaw;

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
    enunciado,
    banca: bancaNome,
    nivel: mapNivel(q.nivel),
    ano: typeof q.ano === "number" ? q.ano : null,
    gabarito: "", // sob demanda via /gabarito
    explicacao: null,
    alternativas,
    fonte: "api",
  };
}

export async function buscarGabaritoApi(
  questaoId: string,
): Promise<{ resposta: string; anulada: boolean } | null> {
  if (!getApiKey()) return null;
  const res = await fetch(`${BASE}/questoes/${encodeURIComponent(questaoId)}/gabarito`, {
    headers: {
      Accept: "application/json",
      "x-api-key": getApiKey()!,
    },
    cache: "no-store",
  });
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

    try {
      const bancaId = await resolveBancaId(filtro.banca);
      if (bancaId != null) params.set("bancaId", String(bancaId));

      const { materiaId, topicoId } = await resolveMateriaTopicoFromAssunto(
        filtro.assuntoId,
      );
      if (materiaId != null) params.set("materiaId", String(materiaId));
      if (topicoId != null) params.set("topicoId", String(topicoId));
    } catch {
      // filtros auxiliares são best-effort; listagem ainda funciona
    }

    const data = await apiGet<ListaResposta>(`/questoes?${params.toString()}`);
    const items = data.content ?? [];
    return items.map(mapQuestao);
  }
}
