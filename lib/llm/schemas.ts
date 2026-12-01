import { z } from "zod";

export const NivelEscolaridadeSchema = z.enum(["MEDIO", "SUPERIOR"]);

export const TriagemCargoSchema = z.object({
  nome: z.string(),
  nivel: NivelEscolaridadeSchema,
  materias: z.array(
    z.object({
      nome: z.string(),
      peso: z.number().default(1),
      qtdQuestoes: z.number().optional(),
    }),
  ),
});

export const TriagemResultSchema = z.object({
  banca: z.string().optional(),
  titulo: z.string().optional(),
  cargos: z.array(TriagemCargoSchema),
});

export type TriagemResult = z.infer<typeof TriagemResultSchema>;

export const EstruturaAssuntoSchema = z.object({
  nome: z.string(),
  altaIncidencia: z.boolean().default(false),
});

export const EstruturaTopicoSchema = z.object({
  nome: z.string(),
  assuntos: z.array(EstruturaAssuntoSchema),
});

export const EstruturaMateriaSchema = z.object({
  nome: z.string(),
  peso: z.number().default(1),
  topicos: z.array(EstruturaTopicoSchema),
});

export const EstruturacaoResultSchema = z.object({
  materias: z.array(EstruturaMateriaSchema),
});

export type EstruturacaoResult = z.infer<typeof EstruturacaoResultSchema>;
