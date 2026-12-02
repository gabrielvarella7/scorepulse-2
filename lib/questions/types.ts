import type { NivelEscolaridade } from "@prisma/client";

export type QuestaoFiltro = {
  assuntoId?: string;
  banca?: string;
  nivel?: NivelEscolaridade;
  ano?: string;
  materia?: string;
  assunto?: string;
  topico?: string;
  busca?: string;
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
  materia?: string | null;
  topico?: string | null;
  nomeProva?: string | null;
  textoAssociado?: string | null;
};

export interface QuestionProvider {
  buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]>;
}
