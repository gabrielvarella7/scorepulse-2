import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Params = Promise<{ id: string }>;

export async function DELETE(
  _request: Request,
  { params }: { params: Params },
) {
  try {
    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
    }

    const existing = await prisma.edital.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Prova não encontrada" }, { status: 404 });
    }

    await prisma.edital.delete({ where: { id } });
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao excluir prova" },
      { status: 500 },
    );
  }
}
