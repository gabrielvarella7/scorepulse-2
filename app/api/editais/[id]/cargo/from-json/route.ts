import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  parseEstruturaJson,
  persistEstruturaCargo,
} from "@/lib/editais/persist-estrutura";
import { unwrapJsonText } from "@/lib/editais/persist-triagem";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Params = Promise<{ id: string }>;

export async function POST(
  request: Request,
  context: { params: Params },
) {
  try {
    const { id: editalId } = await context.params;
    const body = (await request.json()) as {
      cargoId?: string;
      text?: string;
      json?: unknown;
    };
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

    let raw: unknown;
    if (typeof body.text === "string" && body.text.trim()) {
      raw = unwrapJsonText(body.text);
    } else if (body.json != null) {
      raw =
        typeof body.json === "string" ? unwrapJsonText(body.json) : body.json;
    } else {
      return NextResponse.json(
        { error: "Envie o texto (.txt) da estrutura" },
        { status: 400 },
      );
    }

    const estrutura = parseEstruturaJson(raw);
    const qtdPorNome = new Map(
      cargo.materias.map((m) => [m.nome.toLowerCase(), m.qtdQuestoes]),
    );

    const updated = await persistEstruturaCargo({
      editalId,
      cargoId: cargo.id,
      estrutura,
      qtdPorNome,
    });

    return NextResponse.json({
      ...updated,
      redirectTo: `/arvore?editalId=${editalId}&cargoId=${cargo.id}`,
    });
  } catch (err) {
    console.error(err);
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Texto inválido. Cole só o conteúdo estruturado do .txt da estrutura." },
        { status: 400 },
      );
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error:
            "Texto fora do formato (materias[].nome/peso/topicos[].assuntos).",
          details: err.flatten(),
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro" },
      { status: 500 },
    );
  }
}
