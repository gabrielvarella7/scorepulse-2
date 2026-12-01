import { NextResponse } from "next/server";
import type { NivelEscolaridade } from "@prisma/client";
import { getQuestionProvider } from "@/lib/questions/provider";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const assuntoId = searchParams.get("assunto_id") ?? undefined;
  const banca = searchParams.get("banca") ?? undefined;
  const nivelRaw = searchParams.get("nivel");
  const nivel =
    nivelRaw === "MEDIO" || nivelRaw === "SUPERIOR"
      ? (nivelRaw as NivelEscolaridade)
      : undefined;
  const limit = Number(searchParams.get("limit") ?? "20");

  const provider = getQuestionProvider();
  const questoes = await provider.buscar({
    assuntoId,
    banca,
    nivel,
    limit: Number.isFinite(limit) ? limit : 20,
  });

  return NextResponse.json(questoes);
}
