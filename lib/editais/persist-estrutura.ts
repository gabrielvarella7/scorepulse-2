import { prisma } from "@/lib/prisma";
import {
  EstruturacaoResultSchema,
  type EstruturacaoResult,
} from "@/lib/llm/schemas";

export function parseEstruturaJson(raw: unknown): EstruturacaoResult {
  const parsed = EstruturacaoResultSchema.parse(raw);
  if (!parsed.materias.length) {
    throw new Error("O JSON precisa ter ao menos uma matéria em materias[].");
  }
  return parsed;
}

export async function persistEstruturaCargo(opts: {
  editalId: string;
  cargoId: string;
  estrutura: EstruturacaoResult;
  qtdPorNome?: Map<string, number | null>;
}) {
  await prisma.edital.update({
    where: { id: opts.editalId },
    data: { status: "cargo_selecionado" },
  });
  await prisma.cargo.updateMany({
    where: { editalId: opts.editalId },
    data: { selecionado: false },
  });
  await prisma.cargo.update({
    where: { id: opts.cargoId },
    data: { selecionado: true },
  });

  await prisma.materia.deleteMany({ where: { cargoId: opts.cargoId } });

  for (const [mi, mat] of opts.estrutura.materias.entries()) {
    await prisma.materia.create({
      data: {
        cargoId: opts.cargoId,
        nome: mat.nome,
        peso: Number.isFinite(mat.peso) ? mat.peso : 1,
        qtdQuestoes: opts.qtdPorNome?.get(mat.nome.toLowerCase()) ?? null,
        ordem: mi,
        topicos: {
          create: mat.topicos.map((t, ti) => ({
            nome: t.nome,
            ordem: ti,
            assuntos: {
              create: t.assuntos.map((a, ai) => ({
                nome: a.nome,
                altaIncidencia: Boolean(a.altaIncidencia),
                ordem: ai,
              })),
            },
          })),
        },
      },
    });
  }

  await prisma.edital.update({
    where: { id: opts.editalId },
    data: { status: "estruturado" },
  });

  return prisma.cargo.findUnique({
    where: { id: opts.cargoId },
    include: {
      edital: true,
      materias: {
        include: { topicos: { include: { assuntos: true } } },
      },
    },
  });
}
