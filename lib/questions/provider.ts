import { prisma } from "@/lib/prisma";
import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";
import { MockQuestionProvider } from "./mock";

/**
 * Provider baseado no banco (seed). Fallback para mock se vazio.
 */
export class DbQuestionProvider implements QuestionProvider {
  async buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]> {
    const where: {
      banca?: { equals: string; mode?: "insensitive" };
      nivel?: QuestaoFiltro["nivel"];
      assuntos?: { some: { assuntoId: string } };
    } = {};

    if (filtro.banca) {
      // SQLite não tem mode insensitive nativo no Prisma; filtro case-sensitive
      where.banca = { equals: filtro.banca };
    }
    if (filtro.nivel) {
      where.nivel = filtro.nivel;
    }
    if (filtro.assuntoId) {
      where.assuntos = { some: { assuntoId: filtro.assuntoId } };
    }

    const rows = await prisma.questao.findMany({
      where,
      include: { alternativas: { orderBy: { letra: "asc" } } },
      take: filtro.limit ?? 20,
    });

    if (rows.length === 0) {
      return new MockQuestionProvider().buscar(filtro);
    }

    return rows.map(
      (q): QuestaoDTO => ({
        id: q.id,
        enunciado: q.enunciado,
        banca: q.banca,
        nivel: q.nivel,
        ano: q.ano,
        gabarito: q.gabarito,
        explicacao: q.explicacao,
        alternativas: q.alternativas.map((a) => ({
          letra: a.letra,
          texto: a.texto,
        })),
      }),
    );
  }
}

export function getQuestionProvider(): QuestionProvider {
  return new DbQuestionProvider();
}
