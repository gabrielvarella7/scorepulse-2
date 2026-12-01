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
  gabarito: string;
  explicacao: string | null;
  alternativas: { letra: string; texto: string }[];
};

export interface QuestionProvider {
  buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]>;
}
