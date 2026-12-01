import { z } from "zod";

/** Nível alinhado ao enum Prisma NivelEscolaridade */
export const NivelEscolaridadeSchema = z.enum(["MEDIO", "SUPERIOR"]);

export const TriagemMateriaSchema = z.object({
  nome: z.string().describe("Nome da disciplina/matéria do edital"),
  peso: z
    .number()
    .describe("Peso da matéria na prova (use 1 se não informado)"),
  qtdQuestoes: z
    .number()
    .nullable()
    .describe("Quantidade de questões da matéria, ou null se não informado"),
});

export const TriagemCargoSchema = z.object({
  nome: z.string().describe("Nome do cargo conforme o edital"),
  nivel: NivelEscolaridadeSchema.describe(
    "MEDIO ou SUPERIOR conforme escolaridade exigida",
  ),
  materias: z
    .array(TriagemMateriaSchema)
    .describe("Matérias cobradas neste cargo, com peso e qtd de questões"),
});

export const TriagemResultSchema = z.object({
  banca: z
    .string()
    .nullable()
    .describe("Nome da banca organizadora, ou null se não encontrado"),
  titulo: z
    .string()
    .nullable()
    .describe("Título curto do concurso/edital, ou null"),
  cargos: z
    .array(TriagemCargoSchema)
    .describe("Lista de cargos encontrados no edital"),
});

export type TriagemResult = z.infer<typeof TriagemResultSchema>;
export type TriagemCargo = z.infer<typeof TriagemCargoSchema>;

export const EstruturaAssuntoSchema = z.object({
  nome: z.string().describe("Assunto específico e praticável"),
  altaIncidencia: z
    .boolean()
    .describe(
      "true só para os ~15–20% assuntos mais cobrados na banca/nível; default false",
    ),
});

export const EstruturaTopicoSchema = z.object({
  nome: z.string().describe("Tópico (agrupamento intermediário)"),
  assuntos: z
    .array(EstruturaAssuntoSchema)
    .describe("Assuntos concretos sob este tópico"),
});

export const EstruturaMateriaSchema = z.object({
  nome: z.string().describe("Nome da matéria"),
  peso: z.number().describe("Peso da matéria (herdado da triagem quando possível)"),
  topicos: z
    .array(EstruturaTopicoSchema)
    .describe("Árvore de tópicos e assuntos da matéria"),
});

export const EstruturacaoResultSchema = z.object({
  materias: z
    .array(EstruturaMateriaSchema)
    .describe("Árvore Matéria → Tópico → Assunto para o cargo escolhido"),
});

export type EstruturacaoResult = z.infer<typeof EstruturacaoResultSchema>;

export type TriagemNormalizada = {
  banca?: string;
  titulo?: string;
  cargos: Array<{
    nome: string;
    nivel: "MEDIO" | "SUPERIOR";
    materias: Array<{
      nome: string;
      peso: number;
      qtdQuestoes?: number;
    }>;
  }>;
};

/** Normaliza campos nullable da triagem para o formato usado na API/UI. */
export function normalizeTriagem(raw: TriagemResult): TriagemNormalizada {
  return {
    banca: raw.banca ?? undefined,
    titulo: raw.titulo ?? undefined,
    cargos: raw.cargos.map((c) => ({
      nome: c.nome,
      nivel: c.nivel,
      materias: c.materias.map((m) => ({
        nome: m.nome,
        peso: Number.isFinite(m.peso) ? m.peso : 1,
        ...(m.qtdQuestoes != null && Number.isFinite(m.qtdQuestoes)
          ? { qtdQuestoes: m.qtdQuestoes }
          : {}),
      })),
    })),
  };
}
