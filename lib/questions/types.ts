import type { NivelEscolaridade } from "@prisma/client";

export type QuestaoFiltro = {
  assuntoId?: string;
  banca?: string;
  nivel?: NivelEscolaridade;
  limit?: number;
};

export type QuestaoDTO = {
  id: string;
  enunciado: string;
  banca: string;
  nivel: NivelEscolaridade;
  ano: number | null;
  /** Vazio quando a fonte é API das Questões (gabarito sob demanda). */
  gabarito: string;
  explicacao: string | null;
  alternativas: { letra: string; texto: string }[];
  fonte?: "api" | "db" | "mock";
};

export interface QuestionProvider {
  buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]>;
}
