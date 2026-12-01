import Link from "next/link";
import { ExcluirEditalButton } from "@/components/ExcluirEditalButton";
import { isEditalDemo } from "@/lib/editais/demo";
import { prisma } from "@/lib/prisma";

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
          _count: { select: { materias: true } },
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
              const nMaterias = selecionado?._count.materias ?? 0;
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
                        {e.banca ?? "Banca n/d"} · {statusLabel(e.status)} ·{" "}
                        {formatDate(e.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {selecionado && nMaterias > 0 ? (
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
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-zinc-500">Arquivo</dt>
                      <dd className="font-medium text-zinc-800">
                        {e.arquivoNome}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Cargos</dt>
                      <dd className="font-medium text-zinc-800">
                        {e.cargos.length}
                        {selecionado ? ` · ${selecionado.nome}` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Nível</dt>
                      <dd className="font-medium text-zinc-800">
                        {selecionado
                          ? selecionado.nivel === "SUPERIOR"
                            ? "Superior"
                            : "Médio"
                          : "—"}
                      </dd>
                    </div>
                  </dl>
                  {e.cargos.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-600">
                      {e.cargos.map((c) => (
                        <li
                          key={c.id}
                          className={
                            c.selecionado
                              ? "rounded-full bg-sky-100 px-2.5 py-1 text-sky-900"
                              : "rounded-full bg-zinc-100 px-2.5 py-1"
                          }
                        >
                          {c.nome}
                        </li>
                      ))}
                    </ul>
                  ) : null}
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
                        {e.banca ?? "Banca n/d"} · {statusLabel(e.status)} ·{" "}
                        {e.cargos.length} cargo
                        {e.cargos.length === 1 ? "" : "s"}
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
