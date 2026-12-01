import { CargoSelect } from "@/components/CargoSelect";
import { EditalJsonImportForm } from "@/components/EditalJsonImportForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  novo?: string;
}>;

export default async function NovoEditalPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const novoId = typeof params.novo === "string" ? params.novo : null;

  const novoEdital = novoId
    ? await prisma.edital.findUnique({
        where: { id: novoId },
        include: { cargos: { orderBy: { nome: "asc" } } },
      })
    : null;

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Novo edital
        </h1>
        <p className="mt-2 text-zinc-600">
          Baixar .txt do prompt →{" "}
          <a
            href="https://gemini.google.com/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-sky-800 underline underline-offset-2"
          >
            Gemini
          </a>{" "}
          + PDF → Gemini produz/baixa um .txt → Anexar/colar .txt aqui →
          confirmar cargo.
        </p>
      </section>

      <EditalJsonImportForm />

      {novoEdital ? (
        <section
          id={`edital-${novoEdital.id}`}
          className="scroll-mt-24 space-y-3 rounded-xl border-2 border-sky-500 bg-sky-50/40 p-4"
        >
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-sky-700">
              Triagem pronta — confirme o cargo deste edital
            </p>
            <h2 className="font-semibold text-zinc-900">{novoEdital.titulo}</h2>
            <p className="text-sm text-zinc-500">
              {novoEdital.banca ?? "Banca n/d"} · {novoEdital.arquivoNome} ·
              status: {novoEdital.status}
            </p>
          </div>
          {novoEdital.cargos.length > 0 ? (
            <div className="border-t border-sky-100 pt-3">
              <CargoSelect
                editalId={novoEdital.id}
                cargos={novoEdital.cargos}
                banca={novoEdital.banca}
              />
            </div>
          ) : (
            <p className="text-sm text-amber-700">Nenhum cargo na triagem.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
