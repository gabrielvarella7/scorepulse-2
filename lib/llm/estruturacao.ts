import type { EstruturacaoResult } from "./schemas";
import { EstruturacaoResultSchema } from "./schemas";

/**
 * Stub: estruturação Matéria → Tópico → Assunto para o cargo escolhido.
 */
export async function estruturarCargo(
  _cargoNome: string,
  materiasTriagem: { nome: string; peso: number }[],
): Promise<EstruturacaoResult> {
  const mock: EstruturacaoResult = {
    materias: materiasTriagem.map((m) => ({
      nome: m.nome,
      peso: m.peso,
      topicos: [
        {
          nome: `Fundamentos de ${m.nome}`,
          assuntos: [
            { nome: "Conceitos básicos", altaIncidencia: true },
            { nome: "Aplicações práticas", altaIncidencia: false },
          ],
        },
        {
          nome: `Temas avançados de ${m.nome}`,
          assuntos: [
            { nome: "Casos especiais", altaIncidencia: true },
            { nome: "Jurisprudência / atualidades", altaIncidencia: false },
          ],
        },
      ],
    })),
  };

  return EstruturacaoResultSchema.parse(mock);
}
