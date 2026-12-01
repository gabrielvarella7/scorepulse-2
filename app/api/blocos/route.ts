import { NextResponse } from "next/server";
import { NivelEscolaridade } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const BodySchema = z.object({
  assuntoId: z.string().min(1),
  banca: z.string().nullable().optional(),
  nivel: z.enum(["MEDIO", "SUPERIOR"]).nullable().optional(),
  totalQuestoes: z.number().int().positive(),
  acertos: z.number().int().min(0),
  erros: z.number().int().min(0),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const data = BodySchema.parse(json);

    if (data.acertos + data.erros !== data.totalQuestoes) {
      return NextResponse.json(
        { error: "acertos + erros deve igualar totalQuestoes" },
        { status: 400 },
      );
    }

    const assunto = await prisma.assunto.findUnique({
      where: { id: data.assuntoId },
    });
    if (!assunto) {
      return NextResponse.json({ error: "Assunto não encontrado" }, { status: 404 });
    }

    const bloco = await prisma.blocoExercicio.create({
      data: {
        assuntoId: data.assuntoId,
        banca: data.banca ?? null,
        nivel: data.nivel
          ? data.nivel === "MEDIO"
            ? NivelEscolaridade.MEDIO
            : NivelEscolaridade.SUPERIOR
          : null,
        totalQuestoes: data.totalQuestoes,
        acertos: data.acertos,
        erros: data.erros,
      },
    });

    return NextResponse.json(bloco, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.flatten() }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro" },
      { status: 500 },
    );
  }
}
