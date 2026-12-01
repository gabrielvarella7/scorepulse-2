import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPercent, prioridadeEstudo, taxaAcerto } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const editais = await prisma.edital.count();
  const assuntos = await prisma.assunto.findMany({
    include: {
      blocos: true,
      topico: { include: { materia: true } },
    },
  });

  const prioridades = assuntos
    .map((a) => {
      const taxa = taxaAcerto(a.blocos);
      const score = prioridadeEstudo({
        peso: a.topico.materia.peso,
        altaIncidencia: a.altaIncidencia,
        taxa,
      });
      return {
        id: a.id,
        nome: a.nome,
        materia: a.topico.materia.nome,
        altaIncidencia: a.altaIncidencia,
        taxa,
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Relatório de estudos
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600">
          Priorize assuntos com alto peso, alta incidência e taxa de acerto abaixo
          de 70%.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-500">Editais</p>
          <p className="text-2xl font-semibold">{editais}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-500">Assuntos</p>
          <p className="text-2xl font-semibold">{assuntos.length}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-500">Atalhos</p>
          <div className="mt-1 flex flex-col gap-1 text-sm">
            <Link href="/editais" className="text-sky-700 hover:underline">
              Novo edital
            </Link>
            <Link href="/arvore" className="text-sky-700 hover:underline">
              Ver árvore
            </Link>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-zinc-900">Prioridades</h2>
        {prioridades.length === 0 ? (
          <p className="mt-3 text-zinc-600">
            Nenhum assunto ainda. Faça o upload de um edital ou rode o seed.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
            {prioridades.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-zinc-900">{p.nome}</p>
                  <p className="text-sm text-zinc-500">
                    {p.materia}
                    {p.altaIncidencia ? " · Alta incidência" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-zinc-600">
                    Acerto: {formatPercent(p.taxa)}
                  </span>
                  <Link
                    href={`/questoes?assunto_id=${p.id}`}
                    className="rounded-lg bg-sky-700 px-3 py-1.5 font-medium text-white hover:bg-sky-800"
                  >
                    Praticar
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
