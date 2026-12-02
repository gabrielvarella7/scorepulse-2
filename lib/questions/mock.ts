import type { QuestaoDTO, QuestaoFiltro, QuestionProvider } from "./types";

const MOCK: QuestaoDTO[] = [
  {
    id: "4373354",
    enunciado:
      "“Há vinte subpopulações conhecidas de ursos polares”, e algumas delas já apresentam declínio acentuado.\n\nSintaticamente, é CORRETO afirmar que, na oração destacada:",
    banca: "Unochapecó",
    nivel: "SUPERIOR",
    ano: 2026,
    gabarito: "C",
    explicacao:
      "O verbo 'haver' no sentido de existir é impessoal; o termo seguinte é objeto direto.",
    alternativas: [
      {
        letra: "A",
        texto:
          'O núcleo do sujeito da oração é o substantivo "subpopulações", enquanto "vinte" funciona apenas como adjunto adnominal numeral.',
      },
      {
        letra: "B",
        texto:
          'O termo "vinte subpopulações" constitui o sujeito simples da oração, tendo "subpopulações" como núcleo, em concordância semântica com o verbo.',
      },
      {
        letra: "C",
        texto:
          'O termo "vinte subpopulações conhecidas de ursos polares" exerce a função de objeto direto do verbo "há".',
      },
      {
        letra: "D",
        texto:
          'A oração apresenta sujeito inexistente, e o termo "vinte subpopulações conhecidas de ursos polares" atua como predicativo do sujeito implícito.',
      },
    ],
    fonte: "mock",
    materia: "Língua Portuguesa",
    topico: "Sujeito",
    nomeProva:
      "Unochapecó - Prefeitura de Ipuaçu - Professor de Educação Física - 2026",
    textoAssociado: null,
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
    fonte: "mock",
    materia: "Língua Portuguesa",
    topico: "Concordância verbal",
    nomeProva: "CESPE — Simulado",
    textoAssociado: null,
  },
  {
    id: "mock-q3",
    enunciado:
      "Acerca dos princípios da administração pública, assinale a alternativa correta.",
    banca: "CESPE",
    nivel: "SUPERIOR",
    ano: 2023,
    gabarito: "B",
    explicacao:
      "O princípio da legalidade exige que a Administração só atue conforme a lei.",
    alternativas: [
      { letra: "A", texto: "A eficiência dispensa observância da legalidade." },
      { letra: "B", texto: "A legalidade vincula a Administração à lei." },
      { letra: "C", texto: "A moralidade é meramente ética, sem relevância jurídica." },
      { letra: "D", texto: "A publicidade é facultativa em atos administrativos." },
      { letra: "E", texto: "A impessoalidade autoriza favorecimentos pessoais." },
    ],
    fonte: "mock",
    materia: "Direito Administrativo",
    topico: "Princípios",
    nomeProva: "CESPE — Simulado",
    textoAssociado: null,
  },
];

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function overlap(a: string, b: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  return na.includes(nb) || nb.includes(na);
}

export class MockQuestionProvider implements QuestionProvider {
  async buscar(filtro: QuestaoFiltro): Promise<QuestaoDTO[]> {
    let items = [...MOCK];

    const topicHint = [filtro.assunto, filtro.topico, filtro.materia]
      .filter(Boolean)
      .join(" ");

    if (topicHint) {
      const filtered = items.filter(
        (q) =>
          (q.materia && overlap(q.materia, topicHint)) ||
          (q.topico && overlap(q.topico, topicHint)) ||
          (filtro.materia && q.materia && overlap(q.materia, filtro.materia)) ||
          (filtro.assunto && q.topico && overlap(q.topico, filtro.assunto)) ||
          (filtro.topico && q.topico && overlap(q.topico, filtro.topico)),
      );
      // se há filtro de assunto/matéria e nada bate, não devolve questões aleatórias
      items = filtered;
    }

    if (filtro.banca) {
      items = items.filter(
        (q) => q.banca.toLowerCase() === filtro.banca!.toLowerCase(),
      );
    }
    if (filtro.nivel) {
      items = items.filter((q) => q.nivel === filtro.nivel);
    }

    // carimba contexto do Praticar no breadcrumb
    if (filtro.materia || filtro.assunto || filtro.topico) {
      items = items.map((q) => ({
        ...q,
        materia: filtro.materia || q.materia,
        topico: filtro.assunto || filtro.topico || q.topico,
      }));
    }

    const limit = filtro.limit ?? 10;
    return items.slice(0, limit);
  }
}
