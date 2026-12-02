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
  const rawLimit = Number(searchParams.get("limit") ?? "20");
  const limit = Math.min(
    Math.max(Number.isFinite(rawLimit) ? rawLimit : 20, 1),
    50,
  );

  const provider = getQuestionProvider();
  const questoes = await provider.buscar({
    assuntoId,
    banca,
    nivel,
    limit,
  });

  return NextResponse.json(questoes);
}
