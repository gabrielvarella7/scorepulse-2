/** Prompt para colar no Google AI Studio (ou outro chat) com o PDF do edital. */
export const TRIAGEM_STUDIO_PROMPT = `Você é especialista em concursos públicos brasileiros.
Analise o PDF do edital anexo e responda APENAS com um único objeto JSON válido (sem markdown, sem comentários) neste formato exato:

{
  "banca": "string ou null",
  "titulo": "string curta do concurso/edital ou null",
  "cargos": [
    {
      "nome": "nome do cargo conforme o edital",
      "nivel": "MEDIO" | "SUPERIOR",
      "materias": [
        {
          "nome": "disciplina",
          "peso": 1,
          "qtdQuestoes": null
        }
      ]
    }
  ]
}

Regras:
- Identifique a banca (CESPE/Cebraspe, FCC, FGV, VUNESP, IBFC, etc.) ou null.
- Liste TODOS os cargos com escolaridade MEDIO ou SUPERIOR.
- Para cada cargo, liste as matérias da prova objetiva (ou discursiva principal) com peso e qtdQuestoes (número ou null).
- Se o peso não estiver explícito, use 1.
- Ignore cronogramas, taxas e anexos sem conteúdo programático.
- Não invente cargos/matérias fora do edital.
- Saída: somente o JSON.`;

export const TRIAGEM_JSON_EXAMPLE = `{
  "banca": "IBFC",
  "titulo": "CREMERJ — Concurso Público 1/2026",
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

export const ESTRUTURA_STUDIO_PROMPT = `Você é especialista em concursos públicos brasileiros e em conteúdo programático.
Com base no PDF do edital anexo e no cargo indicado abaixo, responda APENAS com um único objeto JSON válido (sem markdown) neste formato:

{
  "materias": [
    {
      "nome": "nome da matéria",
      "peso": 1,
      "topicos": [
        {
          "nome": "tópico",
          "assuntos": [
            { "nome": "assunto específico", "altaIncidencia": true }
          ]
        }
      ]
    }
  ]
}

Regras:
- Hierarquia: Matéria → Tópico → Assunto.
- Expanda tópicos genéricos em assuntos concretos e praticáveis.
- Use as matérias da triagem como base (não invente matérias fora do edital).
- altaIncidencia=true quando costuma cair com frequência na banca/nível.
- Saída: somente o JSON.`;
