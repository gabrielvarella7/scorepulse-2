/** Prompt curto (triagem) — baixar .txt para o Gemini. */
export const TRIAGEM_STUDIO_PROMPT = `Analise o PDF do edital anexo.

IMPORTANTE — como responder:
- NÃO escreva a resposta no chat (sem paredes de texto, sem markdown, sem prosa).
- PRODUZA / baixe um arquivo .txt (plain text) com o conteúdo abaixo e entregue SÓ esse arquivo.
- O .txt deve conter APENAS o objeto estruturado (nada antes nem depois):

{"banca":string|null,"titulo":string|null,"cargos":[{"nome":string,"nivel":"MEDIO"|"SUPERIOR","materias":[{"nome":string,"peso":number,"qtdQuestoes":number|null}]}]}

Regras: todos os cargos MEDIO/SUPERIOR; matérias da prova com peso (1 se omitido) e qtdQuestoes (null se omitido); não invente; ignore cronograma/taxas.`;

export const TRIAGEM_TXT_EXAMPLE = `{
  "banca": "IBFC",
  "titulo": "CREMERJ — Concurso 1/2026",
  "cargos": [
    {
      "nome": "Analista Administrativo",
      "nivel": "SUPERIOR",
      "materias": [
        { "nome": "Língua Portuguesa", "peso": 1, "qtdQuestoes": 10 },
        { "nome": "Direito Administrativo", "peso": 2, "qtdQuestoes": 15 }
      ]
    }
  ]
}`;

/** @deprecated use TRIAGEM_TXT_EXAMPLE */
export const TRIAGEM_JSON_EXAMPLE = TRIAGEM_TXT_EXAMPLE;

/** Prompt curto (estruturação) — pouca alta incidência (máx. ~20% dos assuntos). */
export const ESTRUTURA_STUDIO_PROMPT = `Com o PDF do edital e o cargo abaixo, gere a árvore de estudos.

IMPORTANTE — como responder:
- NÃO escreva a resposta no chat (sem paredes de texto, sem markdown, sem prosa).
- PRODUZA / baixe um arquivo .txt (plain text) com o conteúdo abaixo e entregue SÓ esse arquivo.
- O .txt deve conter APENAS o objeto estruturado (nada antes nem depois):

{"materias":[{"nome":string,"peso":number,"topicos":[{"nome":string,"assuntos":[{"nome":string,"altaIncidencia":boolean}]}]}]}

Regras: Matéria→Tópico→Assunto concretos; use matérias da triagem; NÃO marque a maioria como alta incidência — altaIncidencia=true só nos ~15–20% mais cobrados na banca/nível (resto false).`;

export const TRIAGEM_PROMPT_FILENAME = "scorepulse-prompt-triagem.txt";
export const ESTRUTURA_PROMPT_FILENAME = "scorepulse-prompt-estrutura.txt";

/** Primary chat for Gabriel — gemini.google.com */
export const GEMINI_STUDIO_URL = "https://gemini.google.com/";
