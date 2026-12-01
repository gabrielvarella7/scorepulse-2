import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { estruturarCargo } from "@/lib/llm/estruturacao";

type Params = Promise<{ id: string }>;

export async function POST(
  request: Request,
  context: { params: Params },
) {
  try {
    const { id: editalId } = await context.params;
    const body = (await request.json()) as { cargoId?: string };
    if (!body.cargoId) {
      return NextResponse.json({ error: "cargoId obrigatório" }, { status: 400 });
    }

    const cargo = await prisma.cargo.findFirst({
      where: { id: body.cargoId, editalId },
      include: { materias: true },
    });
    if (!cargo) {
      return NextResponse.json({ error: "Cargo não encontrado" }, { status: 404 });
    }

    await prisma.cargo.updateMany({
      where: { editalId },
      data: { selecionado: false },
    });
    await prisma.cargo.update({
      where: { id: cargo.id },
      data: { selecionado: true },
    });

    // Limpa árvore anterior do cargo e reestrutura (stub LLM)
    await prisma.materia.deleteMany({ where: { cargoId: cargo.id } });

    const estrutura = await estruturarCargo(
      cargo.nome,
      cargo.materias.map((m) => ({ nome: m.nome, peso: m.peso })),
    );

    for (const [mi, mat] of estrutura.materias.entries()) {
      await prisma.materia.create({
        data: {
          cargoId: cargo.id,
          nome: mat.nome,
          peso: mat.peso,
          ordem: mi,
          topicos: {
            create: mat.topicos.map((t, ti) => ({
              nome: t.nome,
              ordem: ti,
              assuntos: {
                create: t.assuntos.map((a, ai) => ({
                  nome: a.nome,
                  altaIncidencia: a.altaIncidencia,
                  ordem: ai,
                })),
              },
            })),
          },
        },
      });
    }

    await prisma.edital.update({
      where: { id: editalId },
      data: { status: "estruturado" },
    });

    const updated = await prisma.cargo.findUnique({
      where: { id: cargo.id },
      include: {
        materias: {
          include: { topicos: { include: { assuntos: true } } },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro" },
      { status: 500 },
    );
  }
}
