import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { estruturarCargoPdf } from "@/lib/llm/estruturacao";
import { lerPdfBytes } from "@/lib/llm/pdf";

export const runtime = "nodejs";
export const maxDuration = 120;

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

    const edital = await prisma.edital.findUnique({ where: { id: editalId } });
    if (!edital) {
      return NextResponse.json({ error: "Edital não encontrado" }, { status: 404 });
    }

    const cargo = await prisma.cargo.findFirst({
      where: { id: body.cargoId, editalId },
      include: { materias: { orderBy: { ordem: "asc" } } },
    });
    if (!cargo) {
      return NextResponse.json({ error: "Cargo não encontrado" }, { status: 404 });
    }

    await prisma.edital.update({
      where: { id: editalId },
      data: { status: "cargo_selecionado" },
    });

    await prisma.cargo.updateMany({
      where: { editalId },
      data: { selecionado: false },
    });
    await prisma.cargo.update({
      where: { id: cargo.id },
      data: { selecionado: true },
    });

    const materiasTriagem = cargo.materias.map((m) => ({
      nome: m.nome,
      peso: m.peso,
      qtdQuestoes: m.qtdQuestoes,
    }));
    const qtdPorNome = new Map(
      cargo.materias.map((m) => [m.nome.toLowerCase(), m.qtdQuestoes]),
    );

    const pdfBytes = await lerPdfBytes(edital.arquivoPath);
    const estrutura = await estruturarCargoPdf({
      pdfBytes,
      arquivoNome: edital.arquivoNome,
      cargoNome: cargo.nome,
      nivel: cargo.nivel,
      banca: edital.banca,
      materiasTriagem,
    });

    // Substitui a árvore preliminar da triagem pela estruturação completa
    await prisma.materia.deleteMany({ where: { cargoId: cargo.id } });

    for (const [mi, mat] of estrutura.materias.entries()) {
      await prisma.materia.create({
        data: {
          cargoId: cargo.id,
          nome: mat.nome,
          peso: mat.peso,
          qtdQuestoes: qtdPorNome.get(mat.nome.toLowerCase()) ?? null,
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
        edital: true,
        materias: {
          include: { topicos: { include: { assuntos: true } } },
        },
      },
    });

    return NextResponse.json({
      ...updated,
      redirectTo: `/arvore?editalId=${editalId}&cargoId=${cargo.id}`,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro" },
      { status: 500 },
    );
  }
}
