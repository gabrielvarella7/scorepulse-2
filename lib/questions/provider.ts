import { prisma } from "@/lib/prisma";
import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";
import { MockQuestionProvider } from "./mock";
import {
  ApiDasQuestoesProvider,
  hasApiDasQuestoesKey,
} from "./api-das-questoes";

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
      where.banca = { equals: filtro.banca };
    }
    if (filtro.nivel) {
      where.nivel = filtro.nivel;
    }
    if (filtro.assuntoId) {
      where.assuntos = { some: { assuntoId: filtro.assuntoId } };
    }

    const take = Math.min(Math.max(filtro.limit ?? 20, 1), 50);

    const rows = await prisma.questao.findMany({
      where,
      include: { alternativas: { orderBy: { letra: "asc" } } },
      take,
    });

    if (rows.length === 0) {
      // Sem vínculo no banco: mock só se houver contexto de matéria/assunto,
      // para o Praticar não cair em questões de outro tema.
      return new MockQuestionProvider().buscar({
        ...filtro,
        limit: take,
      });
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
        fonte: "db",
        materia: null,
        topico: null,
        nomeProva: null,
        textoAssociado: null,
      }),
    );
  }
}

class PreferApiQuestionProvider implements QuestionProvider {
  async buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]> {
    if (hasApiDasQuestoesKey()) {
      try {
        const api = await new ApiDasQuestoesProvider().buscar(filtro);
        if (api.length > 0) return api;
      } catch {
        // cai no banco/mock
      }
    }
    return new DbQuestionProvider().buscar(filtro);
  }
}

export function getQuestionProvider(): QuestionProvider {
  return new PreferApiQuestionProvider();
}
