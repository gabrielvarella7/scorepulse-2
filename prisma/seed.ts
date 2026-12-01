import {
  NivelEscolaridade,
  OrigemNo,
  PrismaClient,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.questaoAssunto.deleteMany();
  await prisma.alternativa.deleteMany();
  await prisma.questao.deleteMany();
  await prisma.blocoExercicio.deleteMany();
  await prisma.assunto.deleteMany();
  await prisma.topico.deleteMany();
  await prisma.materia.deleteMany();
  await prisma.cargo.deleteMany();
  await prisma.edital.deleteMany();

  const edital = await prisma.edital.create({
    data: {
      titulo: "Edital Demo — Órgão Federal",
      banca: "CESPE",
      arquivoNome: "edital-demo.pdf",
      arquivoPath: "uploads/edital-demo.pdf",
      textoExtraido: "Texto stub do edital demo.",
      status: "estruturado",
      cargos: {
        create: [
          {
            nome: "Analista Administrativo",
            nivel: NivelEscolaridade.SUPERIOR,
            selecionado: true,
            materias: {
              create: [
                {
                  nome: "Direito Administrativo",
                  peso: 3,
                  qtdQuestoes: 25,
                  ordem: 0,
                  origem: OrigemNo.IA,
                  topicos: {
                    create: [
                      {
                        nome: "Princípios da Administração",
                        ordem: 0,
                        assuntos: {
                          create: [
                            {
                              nome: "Legalidade, Impessoalidade e Moralidade",
                              altaIncidencia: true,
                              ordem: 0,
                            },
                            {
                              nome: "Publicidade e Eficiência",
                              altaIncidencia: false,
                              ordem: 1,
                            },
                          ],
                        },
                      },
                      {
                        nome: "Atos Administrativos",
                        ordem: 1,
                        assuntos: {
                          create: [
                            {
                              nome: "Elementos e atributos",
                              altaIncidencia: true,
                              ordem: 0,
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  nome: "Língua Portuguesa",
                  peso: 2,
                  qtdQuestoes: 20,
                  ordem: 1,
                  origem: OrigemNo.IA,
                  topicos: {
                    create: [
                      {
                        nome: "Concordância",
                        ordem: 0,
                        assuntos: {
                          create: [
                            {
                              nome: "Concordância verbal",
                              altaIncidencia: true,
                              ordem: 0,
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
          {
            nome: "Técnico Administrativo",
            nivel: NivelEscolaridade.MEDIO,
            selecionado: false,
          },
        ],
      },
    },
    include: {
      cargos: {
        include: {
          materias: {
            include: {
              topicos: { include: { assuntos: true } },
            },
          },
        },
      },
    },
  });

  const cargo = edital.cargos.find((c) => c.selecionado)!;
  const assuntos = cargo.materias.flatMap((m) =>
    m.topicos.flatMap((t) => t.assuntos),
  );
  const assuntoPrincipios = assuntos.find((a) =>
    a.nome.includes("Legalidade"),
  )!;
  const assuntoConcordancia = assuntos.find((a) =>
    a.nome.includes("Concordância"),
  )!;

  await prisma.blocoExercicio.createMany({
    data: [
      {
        assuntoId: assuntoPrincipios.id,
        banca: "CESPE",
        nivel: NivelEscolaridade.SUPERIOR,
        totalQuestoes: 10,
        acertos: 6,
        erros: 4,
      },
      {
        assuntoId: assuntoConcordancia.id,
        banca: "CESPE",
        nivel: NivelEscolaridade.SUPERIOR,
        totalQuestoes: 8,
        acertos: 7,
        erros: 1,
      },
    ],
  });

  const q1 = await prisma.questao.create({
    data: {
      enunciado:
        "Acerca dos princípios da administração pública, assinale a alternativa correta.",
      banca: "CESPE",
      nivel: NivelEscolaridade.SUPERIOR,
      ano: 2023,
      gabarito: "B",
      explicacao:
        "O princípio da legalidade exige que a Administração só atue conforme a lei.",
      alternativas: {
        create: [
          { letra: "A", texto: "A eficiência dispensa observância da legalidade." },
          { letra: "B", texto: "A legalidade vincula a Administração à lei." },
          { letra: "C", texto: "A moralidade é meramente ética, sem relevância jurídica." },
          { letra: "D", texto: "A publicidade é facultativa em atos administrativos." },
          { letra: "E", texto: "A impessoalidade autoriza favorecimentos pessoais." },
        ],
      },
      assuntos: {
        create: [{ assuntoId: assuntoPrincipios.id }],
      },
    },
  });

  const q2 = await prisma.questao.create({
    data: {
      enunciado:
        "Em relação à concordância verbal, indique a opção em que a frase está correta.",
      banca: "CESPE",
      nivel: NivelEscolaridade.MEDIO,
      ano: 2022,
      gabarito: "A",
      explicacao: "O verbo concorda com o sujeito composto de forma adequada.",
      alternativas: {
        create: [
          { letra: "A", texto: "A maioria dos candidatos aprovou-se no concurso." },
          { letra: "B", texto: "Houveram muitos interessados na vaga." },
          { letra: "C", texto: "Fazem dois anos que ele estuda." },
          { letra: "D", texto: "Existe várias dúvidas sobre o edital." },
          { letra: "E", texto: "Seje bem-vindo ao curso." },
        ],
      },
      assuntos: {
        create: [{ assuntoId: assuntoConcordancia.id }],
      },
    },
  });

  console.log("Seed OK:", {
    editalId: edital.id,
    questoes: [q1.id, q2.id],
    assuntos: assuntos.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
