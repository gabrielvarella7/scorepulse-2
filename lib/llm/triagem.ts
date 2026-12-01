import type { TriagemResult } from "./schemas";
import { TriagemResultSchema } from "./schemas";

/**
 * Stub: triagem de edital (PDF → JSON).
 * Quando GOOGLE_GENERATIVE_AI_API_KEY estiver setada, integrar generateObject + getGeminiModel.
 */
export async function triarEdital(_textoPdf: string): Promise<TriagemResult> {
  const mock: TriagemResult = {
    banca: "CESPE",
    titulo: "Edital exemplo (stub)",
    cargos: [
      {
        nome: "Analista Administrativo",
        nivel: "SUPERIOR",
        materias: [
          { nome: "Língua Portuguesa", peso: 2, qtdQuestoes: 20 },
          { nome: "Direito Administrativo", peso: 3, qtdQuestoes: 25 },
          { nome: "Raciocínio Lógico", peso: 1, qtdQuestoes: 10 },
        ],
      },
      {
        nome: "Técnico Administrativo",
        nivel: "MEDIO",
        materias: [
          { nome: "Língua Portuguesa", peso: 2, qtdQuestoes: 15 },
          { nome: "Informática", peso: 1, qtdQuestoes: 10 },
        ],
      },
    ],
  };

  return TriagemResultSchema.parse(mock);
}
