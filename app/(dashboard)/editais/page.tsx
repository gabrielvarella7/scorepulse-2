import Link from "next/link";
import { ExcluirEditalButton } from "@/components/ExcluirEditalButton";
import { isEditalDemo } from "@/lib/editais/demo";
import { prisma } from "@/lib/prisma";
import { formatPercent, taxaAcerto } from "@/lib/stats";

export const dynamic = "force-dynamic";

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);
}

function statusLabel(status: string) {
  switch (status) {
    case "triagem":
      return "Triagem";
    case "cargo_selecionado":
      return "Cargo selecionado";
    case "estruturado":
      return "Estruturado";
    default:
      return status;
  }
}

export default async function EditaisPage() {
  const editais = await prisma.edital.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      cargos: {
        orderBy: { nome: "asc" },
        include: {
          materias: {
            orderBy: { ordem: "asc" },
            include: {
              topicos: {
                include: {
                  assuntos: { include: { blocos: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  const reais = editais.filter((e) => !isEditalDemo(e));
  const demos = editais.filter((e) => isEditalDemo(e));

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Provas
        </h1>
        <p className="mt-2 text-zinc-600">
          Resumo de cada prova importada.{" "}
          <Link href="/" className="font-medium text-sky-700 hover:underline">
            Nova prova
          </Link>
        </p>
      </section>

      <section className="space-y-4">
        {reais.length === 0 ? (
          <p className="text-zinc-600">
            Nenhuma prova ainda. Importe em{" "}
            <Link href="/" className="text-sky-700 hover:underline">
              Nova prova
            </Link>
            .
          </p>
        ) : (
          <ul className="space-y-4">
            {reais.map((e) => {
              const selecionado = e.cargos.find((c) => c.selecionado);
              const materias = selecionado?.materias ?? [];
              const estruturado = materias.length > 0;
              return (
                <li
                  key={e.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-zinc-900">
                        {e.titulo}
                      </h2>
                      <p className="mt-1 text-sm text-zinc-500">
                        {e.banca ?? "Banca n/d"}
                        {selecionado ? ` · ${selecionado.nome}` : ""}
                        {selecionado
                          ? ` · ${selecionado.nivel === "SUPERIOR" ? "Superior" : "Médio"}`
                          : ""}{" "}
                        · {statusLabel(e.status)} · {formatDate(e.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {estruturado && selecionado ? (
                        <Link
                          href={`/arvore?editalId=${e.id}&cargoId=${selecionado.id}`}
                          className="rounded-lg bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800"
                        >
                          Conteúdo Programático
                        </Link>
                      ) : (
                        <Link
                          href={`/?novo=${e.id}`}
                          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:border-sky-600 hover:text-sky-800"
                        >
                          Continuar
                        </Link>
                      )}
                      <ExcluirEditalButton editalId={e.id} titulo={e.titulo} />
                    </div>
                  </div>

                  {estruturado ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {materias.map((m, idx) => {
                        const blocos = m.topicos.flatMap((t) =>
                          t.assuntos.flatMap((a) => a.blocos),
                        );
                        const media = taxaAcerto(blocos);
                        const mediaLabel = formatPercent(media);
                        const mediaTone =
                          media === null
                            ? "text-zinc-400"
                            : media >= 0.7
                              ? "text-emerald-700"
                              : "text-rose-600";
                        return (
                          <div
                            key={m.id}
                            className="rounded-lg border border-zinc-200 bg-zinc-50/80 px-3 py-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-zinc-900">
                                {idx + 1} — {m.nome}
                              </p>
                              <p
                                className={`text-lg font-semibold leading-none ${mediaTone}`}
                              >
                                {mediaLabel}
                              </p>
                            </div>
                            <p className="mt-1 text-xs text-zinc-500">
                              peso {m.peso}
                              {m.qtdQuestoes != null
                                ? ` · ${m.qtdQuestoes} q.`
                                : ""}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-zinc-500">
                      Sem matérias ainda — continue a triagem / estruturação.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {demos.length > 0 ? (
        <section className="space-y-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-700">
              Demonstração (seed)
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Dados fictícios locais — não misturar com provas reais.
            </p>
          </div>
          <ul className="space-y-3">
            {demos.map((e) => {
              const selecionado = e.cargos.find((c) => c.selecionado);
              return (
                <li
                  key={e.id}
                  className="rounded-lg border border-zinc-200 bg-white p-3 opacity-90"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium text-zinc-800">{e.titulo}</h3>
                      <p className="text-sm text-zinc-500">
                        {e.banca ?? "Banca n/d"} · {statusLabel(e.status)}
                        {selecionado ? ` · ${selecionado.nome}` : ""}
                      </p>
                    </div>
                    <ExcluirEditalButton editalId={e.id} titulo={e.titulo} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
