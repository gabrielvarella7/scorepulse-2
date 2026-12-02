import { NextResponse } from "next/server";
import {
  buscarGabaritoApi,
  hasApiDasQuestoesKey,
} from "@/lib/questions/api-das-questoes";
import { prisma } from "@/lib/prisma";

type Body = {
  respostas: Record<string, string>;
};

/**
 * Corrige um bloco: para IDs da API das Questões busca gabarito sob demanda;
 * para IDs locais usa o gabarito do banco.
 */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const respostas = body.respostas ?? {};
  const ids = Object.keys(respostas);
  if (ids.length === 0) {
    return NextResponse.json({ error: "respostas vazias" }, { status: 400 });
  }
  if (ids.length > 50) {
    return NextResponse.json({ error: "limite de 50 questões" }, { status: 400 });
  }

  const gabaritos: Record<
    string,
    { resposta: string | null; anulada: boolean; fonte: string }
  > = {};

  const numericIds = ids.filter((id) => /^\d+$/.test(id));
  const localIds = ids.filter((id) => !/^\d+$/.test(id));

  if (numericIds.length > 0 && hasApiDasQuestoesKey()) {
    await Promise.all(
      numericIds.map(async (id) => {
        try {
          const g = await buscarGabaritoApi(id);
          gabaritos[id] = {
            resposta: g?.resposta ?? null,
            anulada: Boolean(g?.anulada),
            fonte: "api",
          };
        } catch {
          gabaritos[id] = { resposta: null, anulada: false, fonte: "api" };
        }
      }),
    );
  } else if (numericIds.length > 0) {
    for (const id of numericIds) {
      gabaritos[id] = { resposta: null, anulada: false, fonte: "api" };
    }
  }

  if (localIds.length > 0) {
    const rows = await prisma.questao.findMany({
      where: { id: { in: localIds } },
      select: { id: true, gabarito: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r.gabarito]));
    for (const id of localIds) {
      const g = byId.get(id);
      gabaritos[id] = {
        resposta: g ? g.toUpperCase() : null,
        anulada: false,
        fonte: "db",
      };
    }
  }

  let acertos = 0;
  let erros = 0;
  let anuladas = 0;
  let semGabarito = 0;

  for (const id of ids) {
    const escolha = String(respostas[id] ?? "")
      .trim()
      .toUpperCase();
    const g = gabaritos[id];
    if (!g || g.anulada) {
      if (g?.anulada) anuladas += 1;
      else semGabarito += 1;
      continue;
    }
    if (!g.resposta) {
      semGabarito += 1;
      continue;
    }
    if (escolha === g.resposta) acertos += 1;
    else erros += 1;
  }

  return NextResponse.json({
    total: ids.length,
    acertos,
    erros,
    anuladas,
    semGabarito,
    gabaritos,
  });
}
