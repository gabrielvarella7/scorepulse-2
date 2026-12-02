import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPercent, taxaAcerto } from "@/lib/stats";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  editalId?: string;
  cargoId?: string;
}>;

export default async function ConteudoProgramaticoPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  const cargo = params.cargoId
    ? await prisma.cargo.findUnique({
        where: { id: params.cargoId },
        include: {
          edital: true,
          materias: {
            orderBy: { ordem: "asc" },
            include: {
              topicos: {
                orderBy: { ordem: "asc" },
                include: {
                  assuntos: {
                    orderBy: { ordem: "asc" },
                    include: { blocos: true },
                  },
                },
              },
            },
          },
        },
      })
    : await prisma.cargo.findFirst({
        where: {
          selecionado: true,
          ...(params.editalId ? { editalId: params.editalId } : {}),
          materias: { some: {} },
        },
        orderBy: { updatedAt: "desc" },
        include: {
          edital: true,
          materias: {
            orderBy: { ordem: "asc" },
            include: {
              topicos: {
                orderBy: { ordem: "asc" },
                include: {
                  assuntos: {
                    orderBy: { ordem: "asc" },
                    include: { blocos: true },
                  },
                },
              },
            },
          },
        },
      });

  if (!cargo || cargo.materias.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Conteúdo Programático
        </h1>
        <p className="text-zinc-600">
          Ainda não há conteúdo estruturado. Importe uma prova em{" "}
          <Link href="/" className="text-sky-700 hover:underline">
            Nova prova
          </Link>
          , selecione o cargo e importe o conteúdo — ou abra pela aba{" "}
          <Link href="/editais" className="text-sky-700 hover:underline">
            Provas
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Conteúdo Programático
        </h1>
        <p className="mt-2 text-zinc-600">
          {cargo.edital.titulo} · {cargo.nome}
          {cargo.edital.banca ? ` · ${cargo.edital.banca}` : ""}
        </p>
      </section>

      <div className="space-y-6">
        {cargo.materias.map((m) => {
          const blocosMateria = m.topicos.flatMap((t) =>
            t.assuntos.flatMap((a) => a.blocos),
          );
          const taxaM = taxaAcerto(blocosMateria);
          return (
            <section
              key={m.id}
              className="rounded-xl border border-zinc-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-zinc-900">
                  {m.nome}{" "}
                  <span className="text-sm font-normal text-zinc-500">
                    peso {m.peso}
                  </span>
                </h2>
                <span className="text-sm text-zinc-600">
                  Acerto: {formatPercent(taxaM)}
                </span>
              </div>
              <ul className="mt-4 space-y-4">
                {m.topicos.map((t) => {
                  const taxaT = taxaAcerto(
                    t.assuntos.flatMap((a) => a.blocos),
                  );
                  return (
                    <li key={t.id}>
                      <p className="font-medium text-zinc-800">
                        {t.nome}{" "}
                        <span className="text-sm font-normal text-zinc-500">
                          ({formatPercent(taxaT)})
                        </span>
                      </p>
                      <ul className="mt-2 space-y-2 border-l border-zinc-200 pl-4">
                        {t.assuntos.map((a) => {
                          const taxaA = taxaAcerto(a.blocos);
                          return (
                            <li
                              key={a.id}
                              className="flex flex-wrap items-center justify-between gap-2"
                            >
                              <span className="text-sm text-zinc-700">
                                {a.nome}
                                {a.altaIncidencia ? (
                                  <span className="ml-2 text-xs text-amber-700">
                                    alta incidência
                                  </span>
                                ) : null}
                                <span className="ml-2 text-zinc-500">
                                  {formatPercent(taxaA)}
                                </span>
                              </span>
                              <Link
                                href={`/questoes?assunto_id=${a.id}&materia=${encodeURIComponent(m.nome)}&topico=${encodeURIComponent(t.nome)}&assunto=${encodeURIComponent(a.nome)}&banca=${encodeURIComponent(cargo.edital.banca ?? "")}&nivel=${cargo.nivel}`}
                                className="rounded-lg bg-sky-700 px-3 py-1 text-xs font-medium text-white hover:bg-sky-800"
                              >
                                Praticar
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
