import { generateObject } from "ai";
import {
  buildEstruturaUserContent,
  getLlmModel,
  isContextWindowError,
} from "./provider";
import { estruturacaoMaxChars } from "./pdf";
import {
  EstruturacaoResultSchema,
  type EstruturacaoResult,
} from "./schemas";

export type MateriaTriagemInput = {
  nome: string;
  peso: number;
  qtdQuestoes?: number | null;
};

/**
 * Etapa 2 — Estruturação: com o cargo escolhido, monta a árvore
 * Matéria → Tópico → Assunto a partir de um trecho focado no cargo.
 */
export async function estruturarCargoPdf(params: {
  pdfBytes: Uint8Array | Buffer;
  arquivoNome?: string;
  cargoNome: string;
  nivel: "MEDIO" | "SUPERIOR";
  banca?: string | null;
  materiasTriagem: MateriaTriagemInput[];
}): Promise<EstruturacaoResult> {
  const model = getLlmModel();
  const materiasJson = JSON.stringify(params.materiasTriagem, null, 2);

  const prompt = `Você é especialista em concursos públicos brasileiros e em conteúdo programático.
Com base no edital (trecho focado no cargo ou PDF anexo), estruture a árvore de estudos do cargo selecionado.

Cargo: ${params.cargoNome}
Nível: ${params.nivel}
Banca: ${params.banca ?? "não informada"}

Matérias já identificadas na triagem (preserve nomes e pesos quando fizer sentido):
${materiasJson}

Regras:
- Hierarquia obrigatória: Matéria → Tópico → Assunto.
- Expanda tópicos genéricos do edital (ex.: "Noções de Direito Administrativo", "Língua Portuguesa") em tópicos e assuntos concretos e praticáveis.
- Cada tópico deve ter vários assuntos específicos (não deixe só "conceitos gerais").
- Marque altaIncidencia=true só nos ~15–20% dos assuntos mais cobrados na banca/nível; o restante false (não marque a maioria).
- Use as matérias da triagem como base; pode refinar nomes se o edital for mais preciso, mas não invente matérias fora do edital.
- Mantenha o peso de cada matéria alinhado à triagem.
- Responda apenas com o objeto JSON do schema.`;

  const materiaNomes = params.materiasTriagem.map((m) => m.nome);
  let content = await buildEstruturaUserContent(prompt, params.pdfBytes, {
    arquivoNome: params.arquivoNome,
    cargoNome: params.cargoNome,
    materias: materiaNomes,
    maxChars: estruturacaoMaxChars(),
  });

  let object;
  try {
    ({ object } = await generateObject({
      model,
      schema: EstruturacaoResultSchema,
      schemaName: "EstruturaEditalCargo",
      schemaDescription:
        "Árvore Matéria → Tópico → Assunto com altaIncidencia por assunto",
      messages: [{ role: "user", content }],
    }));
  } catch (err) {
    if (!isContextWindowError(err)) throw err;
    content = await buildEstruturaUserContent(prompt, params.pdfBytes, {
      arquivoNome: params.arquivoNome,
      cargoNome: params.cargoNome,
      materias: materiaNomes,
      maxChars: Math.floor(estruturacaoMaxChars() * 0.5),
    });
    ({ object } = await generateObject({
      model,
      schema: EstruturacaoResultSchema,
      schemaName: "EstruturaEditalCargo",
      schemaDescription:
        "Árvore Matéria → Tópico → Assunto com altaIncidencia por assunto",
      messages: [{ role: "user", content }],
    }));
  }

  const parsed = EstruturacaoResultSchema.parse(object);
  if (!parsed.materias.length) {
    throw new Error(
      "A estruturação não retornou matérias. Tente novamente ou escolha outro cargo.",
    );
  }

  const pesoPorNome = new Map(
    params.materiasTriagem.map((m) => [m.nome.toLowerCase(), m.peso]),
  );
  return {
    materias: parsed.materias.map((m) => ({
      ...m,
      peso:
        pesoPorNome.get(m.nome.toLowerCase()) ??
        (Number.isFinite(m.peso) ? m.peso : 1),
      topicos: m.topicos.map((t) => ({
        ...t,
        assuntos: t.assuntos.map((a) => ({
          ...a,
          altaIncidencia: Boolean(a.altaIncidencia),
        })),
      })),
    })),
  };
}
