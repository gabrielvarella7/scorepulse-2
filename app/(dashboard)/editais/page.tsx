import { CargoSelect } from "@/components/CargoSelect";
import { EditalUploadForm } from "@/components/EditalUploadForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EditaisPage() {
  const editais = await prisma.edital.findMany({
    orderBy: { createdAt: "desc" },
    include: { cargos: { orderBy: { nome: "asc" } } },
  });

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Editais
        </h1>
        <p className="mt-2 text-zinc-600">
          Envie o PDF ao Gemini para triagem, confirme o cargo e gere a árvore
          Matéria → Tópico → Assunto.
        </p>
      </section>

      <EditalUploadForm />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Meus editais</h2>
        {editais.length === 0 ? (
          <p className="text-zinc-600">Nenhum edital ainda.</p>
        ) : (
          <ul className="space-y-4">
            {editais.map((e) => (
              <li
                key={e.id}
                className="rounded-xl border border-zinc-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-zinc-900">{e.titulo}</h3>
                    <p className="text-sm text-zinc-500">
                      {e.banca ?? "Banca n/d"} · {e.arquivoNome} · status:{" "}
                      {e.status}
                    </p>
                  </div>
                </div>
                {e.cargos.length > 0 && (
                  <div className="mt-4 border-t border-zinc-100 pt-3">
                    <CargoSelect editalId={e.id} cargos={e.cargos} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
