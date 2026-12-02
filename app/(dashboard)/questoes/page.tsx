import { BlocoPratica } from "@/components/BlocoPratica";
import { getQuestionProvider } from "@/lib/questions/provider";
import type { NivelEscolaridade } from "@prisma/client";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  assunto_id?: string;
  banca?: string;
  nivel?: string;
}>;

export default async function QuestoesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const assuntoId = params.assunto_id;
  const banca = params.banca || undefined;
  const nivel =
    params.nivel === "MEDIO" || params.nivel === "SUPERIOR"
      ? (params.nivel as NivelEscolaridade)
      : undefined;

  const provider = getQuestionProvider();
  const questoes = await provider.buscar({
    assuntoId,
    banca,
    nivel,
    limit: 10,
  });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Questões
        </h1>
        <p className="mt-2 text-zinc-600">
          Filtros: assunto, banca, nível. Com a chave da API das Questões,
          o bloco vem do acervo real (gabarito na correção). Responda e use{" "}
          <strong>Finalizar Bloco</strong>.
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          {assuntoId ? `assunto=${assuntoId}` : "sem assunto"}
          {banca ? ` · banca=${banca}` : ""}
          {nivel ? ` · nível=${nivel}` : ""}
        </p>
      </section>

      <BlocoPratica
        questoes={questoes}
        assuntoId={assuntoId}
        banca={banca}
        nivel={nivel}
      />
    </div>
  );
}
