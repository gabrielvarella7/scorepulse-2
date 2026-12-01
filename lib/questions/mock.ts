import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";

const MOCK: QuestaoDTO[] = [
  {
    id: "mock-q1",
    enunciado:
      "Acerca dos princípios da administração pública, assinale a alternativa correta.",
    banca: "CESPE",
    nivel: "SUPERIOR",
    ano: 2023,
    gabarito: "B",
    explicacao: "O princípio da legalidade exige que a Administração só atue conforme a lei.",
    alternativas: [
      { letra: "A", texto: "A eficiência dispensa observância da legalidade." },
      { letra: "B", texto: "A legalidade vincula a Administração à lei." },
      { letra: "C", texto: "A moralidade é meramente ética, sem relevância jurídica." },
      { letra: "D", texto: "A publicidade é facultativa em atos administrativos." },
      { letra: "E", texto: "A impessoalidade autoriza favorecimentos pessoais." },
    ],
  },
  {
    id: "mock-q2",
    enunciado:
      "Em relação à concordância verbal, indique a opção em que a frase está correta.",
    banca: "CESPE",
    nivel: "MEDIO",
    ano: 2022,
    gabarito: "A",
    explicacao: "O verbo concorda com o sujeito 'a maioria dos candidatos'.",
    alternativas: [
      { letra: "A", texto: "A maioria dos candidatos aprovou-se no concurso." },
      { letra: "B", texto: "Houveram muitos interessados na vaga." },
      { letra: "C", texto: "Fazem dois anos que ele estuda." },
      { letra: "D", texto: "Existe várias dúvidas sobre o edital." },
      { letra: "E", texto: "Seje bem-vindo ao curso." },
    ],
  },
];

export class MockQuestionProvider implements QuestionProvider {
  async buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]> {
    let items = [...MOCK];
    if (filtro.banca) {
      items = items.filter(
        (q) => q.banca.toLowerCase() === filtro.banca!.toLowerCase(),
      );
    }
    if (filtro.nivel) {
      items = items.filter((q) => q.nivel === filtro.nivel);
    }
    const limit = filtro.limit ?? 10;
    return items.slice(0, limit);
  }
}
