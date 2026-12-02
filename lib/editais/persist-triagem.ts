import { NivelEscolaridade } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  TriagemResultSchema,
  normalizeTriagem,
  type TriagemNormalizada,
} from "@/lib/llm/schemas";

export function parseTriagemJson(raw: unknown): TriagemNormalizada {
  const parsed = TriagemResultSchema.parse(raw);
  if (!parsed.cargos.length) {
    throw new Error("O JSON precisa ter ao menos um cargo em cargos[].");
  }
  return normalizeTriagem(parsed);
}

/** Strip optional markdown fences from pasted model output. */
export function unwrapJsonText(text: string): unknown {
  let t = text.trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) t = fence[1].trim();
  return JSON.parse(t) as unknown;
}

export async function persistTriagemEdital(opts: {
  triagem: TriagemNormalizada;
  /** Display name in Provas — preferred over triagem.titulo when set. */
  titulo?: string | null;
  arquivoNome?: string;
  arquivoPath?: string;
  textoExtraido?: string | null;
}) {
  const titulo =
    (opts.titulo && opts.titulo.trim()) ||
    opts.triagem.titulo ||
    opts.arquivoNome ||
    "Prova importada";

  return prisma.edital.create({
    data: {
      titulo,
      banca: opts.triagem.banca ?? null,
      arquivoNome: opts.arquivoNome ?? "import-json.json",
      arquivoPath: opts.arquivoPath ?? "uploads/import-json.json",
      textoExtraido: opts.textoExtraido ?? null,
      status: "triagem",
      cargos: {
        create: opts.triagem.cargos.map((c) => ({
          nome: c.nome,
          nivel:
            c.nivel === "MEDIO"
              ? NivelEscolaridade.MEDIO
              : NivelEscolaridade.SUPERIOR,
          materias: {
            create: c.materias.map((m, i) => ({
              nome: m.nome,
              peso: m.peso ?? 1,
              qtdQuestoes: m.qtdQuestoes ?? null,
              ordem: i,
            })),
          },
        })),
      },
    },
    include: { cargos: { include: { materias: true } } },
  });
}
