import { CargoSelect } from "@/components/CargoSelect";
import { EditalJsonImportForm } from "@/components/EditalJsonImportForm";
import { EditalUploadForm } from "@/components/EditalUploadForm";
import { isEditalDemo } from "@/lib/editais/demo";
import { getLlmDisplayName } from "@/lib/llm/provider";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  novo?: string;
}>;

export default async function EditaisPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const novoId = typeof params.novo === "string" ? params.novo : null;

  const editais = await prisma.edital.findMany({
    orderBy: { createdAt: "desc" },
    include: { cargos: { orderBy: { nome: "asc" } } },
  });

  const reais = editais.filter((e) => !isEditalDemo(e));
  const demos = editais.filter((e) => isEditalDemo(e));
  const llmLabel = getLlmDisplayName();

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Editais
        </h1>
        <p className="mt-2 text-zinc-600">
          Fluxo principal: prompt curto no{" "}
          <a
            href="https://aistudio.google.com/prompts/new_chat"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-sky-800 underline underline-offset-2"
          >
            Gemini
          </a>{" "}
          → colar JSON aqui → confirmar cargo. API/{llmLabel} é opcional. Depois
          use o panorama de prioridades.
        </p>
      </section>

      <EditalJsonImportForm />

      <details className="rounded-xl border border-zinc-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold text-zinc-800">
          Opcional: upload automático via API ({llmLabel})
        </summary>
        <div className="mt-3">
          <EditalUploadForm llmLabel={llmLabel} />
        </div>
      </details>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Meus editais</h2>
        <p className="text-sm text-zinc-500">
          Cargos da triagem (JSON ou API) — confirme só o cargo deste edital.
        </p>
        {reais.length === 0 ? (
          <p className="text-zinc-600">
            Nenhum edital ainda. Use o tutorial de colar JSON acima; o seed de
            demonstração fica separado mais abaixo.
          </p>
        ) : (
          <ul className="space-y-4">
            {reais.map((e) => {
              const isNovo = novoId === e.id;
              return (
                <li
                  key={e.id}
                  id={`edital-${e.id}`}
                  className={
                    isNovo
                      ? "rounded-xl border-2 border-sky-500 bg-sky-50/40 p-4 scroll-mt-24"
                      : "rounded-xl border border-zinc-200 bg-white p-4"
                  }
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      {isNovo ? (
                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-sky-700">
                          Triagem pronta — confirme o cargo deste edital
                        </p>
                      ) : null}
                      <h3 className="font-semibold text-zinc-900">{e.titulo}</h3>
                      <p className="text-sm text-zinc-500">
                        {e.banca ?? "Banca n/d"} · {e.arquivoNome} · status:{" "}
                        {e.status}
                      </p>
                    </div>
                  </div>
                  {e.cargos.length > 0 ? (
                    <div className="mt-4 border-t border-zinc-100 pt-3">
                      <CargoSelect
                        editalId={e.id}
                        cargos={e.cargos}
                        banca={e.banca}
                      />
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-amber-700">
                      Nenhum cargo na triagem.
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
              Dados fictícios do{" "}
              <code className="text-xs">npx prisma db seed</code> (Analista /
              Técnico Administrativo). Não use estes cargos para um edital novo.
            </p>
          </div>
          <ul className="space-y-3">
            {demos.map((e) => (
              <li
                key={e.id}
                className="rounded-lg border border-zinc-200 bg-white p-3 opacity-90"
              >
                <h3 className="font-medium text-zinc-800">{e.titulo}</h3>
                <p className="text-sm text-zinc-500">
                  {e.banca ?? "Banca n/d"} · {e.arquivoNome} · status: {e.status}
                </p>
                {e.cargos.length > 0 ? (
                  <ul className="mt-2 list-inside list-disc text-sm text-zinc-600">
                    {e.cargos.map((c) => (
                      <li key={c.id}>
                        {c.nome} (
                        {c.nivel === "SUPERIOR" ? "Superior" : "Médio"})
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
