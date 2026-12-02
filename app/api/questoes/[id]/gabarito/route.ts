import { NextResponse } from "next/server";
import {
  buscarGabaritoApi,
  hasApiDasQuestoesKey,
} from "@/lib/questions/api-das-questoes";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  }

  if (!hasApiDasQuestoesKey()) {
    return NextResponse.json(
      { error: "API das Questões não configurada" },
      { status: 503 },
    );
  }

  try {
    const gabarito = await buscarGabaritoApi(id);
    if (!gabarito) {
      return NextResponse.json(
        { error: "Gabarito indisponível para esta questão" },
        { status: 404 },
      );
    }
    return NextResponse.json({
      id,
      resposta: gabarito.resposta,
      anulada: gabarito.anulada,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao buscar gabarito";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
