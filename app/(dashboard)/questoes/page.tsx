import Link from "next/link";
import { Suspense } from "react";
import { BlocoPratica } from "@/components/BlocoPratica";
import { QuestoesFiltro } from "@/components/QuestoesFiltro";
import { getQuestionProvider } from "@/lib/questions/provider";
import { prisma } from "@/lib/prisma";
import type { NivelEscolaridade } from "@prisma/client";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  assunto_id?: string;
  banca?: string;
  nivel?: string;
  ano?: string;
  materia?: string;
  assunto?: string;
  topico?: string;
  busca?: string;
}>;

export default async function QuestoesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const assuntoId = params.assunto_id;

  const assuntoCtx = assuntoId
    ? await prisma.assunto.findUnique({
        where: { id: assuntoId },
        include: {
          topico: {
            include: {
              materia: {
                include: {
                  cargo: { include: { edital: true } },
                },
              },
            },
          },
        },
      })
    : null;

  const materia =
    params.materia ||
    assuntoCtx?.topico.materia.nome ||
    undefined;
  const topico =
    params.topico || assuntoCtx?.topico.nome || undefined;
  const assuntoNome = params.assunto || assuntoCtx?.nome || undefined;
  const banca =
    params.banca ||
    assuntoCtx?.topico.materia.cargo.edital.banca ||
    undefined;
  const nivel =
    params.nivel === "MEDIO" || params.nivel === "SUPERIOR"
      ? (params.nivel as NivelEscolaridade)
      : assuntoCtx?.topico.materia.cargo.nivel;
  const ano = params.ano || undefined;

  const provider = getQuestionProvider();
  const questoes = await provider.buscar({
    assuntoId,
    banca,
    nivel,
    ano,
    materia,
    assunto: assuntoNome,
    topico,
    busca: params.busca,
    limit: 10,
  });

  // Preenche breadcrumb local se a API não trouxe matéria/tópico
  const questoesComContexto = questoes.map((q) => ({
    ...q,
    materia: q.materia || materia || null,
    topico: q.topico || assuntoNome || topico || null,
  }));

  const tituloAssunto = [materia, assuntoNome || topico]
    .filter(Boolean)
    .join(" › ");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              Questões
            </h1>
            {tituloAssunto ? (
              <p className="mt-1 text-sm text-zinc-600">{tituloAssunto}</p>
            ) : (
              <p className="mt-1 text-sm text-zinc-600">
                Filtre ou abra <strong>Praticar</strong> no Conteúdo Programático.
              </p>
            )}
            {(banca || nivel) && (
              <p className="mt-1 text-xs text-zinc-500">
                {banca ? `Banca: ${banca}` : ""}
                {banca && nivel ? " · " : ""}
                {nivel ? `Nível: ${nivel}` : ""}
              </p>
            )}
          </div>
          {assuntoCtx ? (
            <Link
              href={`/arvore?cargoId=${assuntoCtx.topico.materia.cargoId}`}
              className="text-sm text-sky-700 hover:underline"
            >
              ← Voltar ao conteúdo
            </Link>
          ) : null}
        </div>
      </section>

      <Suspense
        fallback={
          <div className="h-40 animate-pulse rounded-xl bg-white/80" />
        }
      >
        <QuestoesFiltro
          initial={{
            banca,
            nivel,
            ano,
            materia,
            assunto: assuntoNome,
            busca: params.busca,
          }}
        />
      </Suspense>

      <BlocoPratica
        questoes={questoesComContexto}
        assuntoId={assuntoId}
        banca={banca}
        nivel={nivel}
      />
    </div>
  );
}
