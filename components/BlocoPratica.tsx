"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { QuestaoCard, type QuestaoCardData } from "@/components/QuestaoCard";

export function BlocoPratica({
  questoes,
  assuntoId,
  banca,
  nivel,
}: {
  questoes: QuestaoCardData[];
  assuntoId?: string;
  banca?: string;
  nivel?: string;
}) {
  const router = useRouter();
  const [resolvidas, setResolvidas] = useState<
    Record<string, { escolha: string; gabarito: string; acertou: boolean }>
  >({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [blocoSalvo, setBlocoSalvo] = useState(false);

  const stats = useMemo(() => {
    const values = Object.values(resolvidas);
    const acertos = values.filter((v) => v.acertou).length;
    return {
      feitas: values.length,
      total: questoes.length,
      acertos,
      erros: values.length - acertos,
    };
  }, [resolvidas, questoes.length]);

  async function salvarBloco() {
    if (!assuntoId) {
      setMensagem(
        `Bloco: ${stats.acertos}/${stats.feitas} acertos (sem assunto — não salvo).`,
      );
      setBlocoSalvo(true);
      return;
    }
    setSalvando(true);
    setMensagem(null);
    try {
      const res = await fetch("/api/blocos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assuntoId,
          banca: banca || null,
          nivel: nivel || null,
          totalQuestoes: stats.feitas,
          acertos: stats.acertos,
          erros: stats.erros,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao salvar bloco");
      setBlocoSalvo(true);
      setMensagem(`Bloco salvo: ${stats.acertos}/${stats.feitas} acertos.`);
      router.refresh();
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : "Erro");
    } finally {
      setSalvando(false);
    }
  }

  if (questoes.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-8 text-center text-zinc-600">
        Nenhuma questão encontrada com esses filtros.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600">
        <span>
          {stats.feitas}/{stats.total} respondidas
          {stats.feitas > 0
            ? ` · ${stats.acertos} certas · ${stats.erros} erradas`
            : ""}
        </span>
      </div>

      {questoes.map((q, idx) => (
        <QuestaoCard
          key={q.id}
          questao={q}
          index={idx + 1}
          onResolved={(payload) => {
            setResolvidas((prev) => ({
              ...prev,
              [payload.id]: {
                escolha: payload.escolha,
                gabarito: payload.gabarito,
                acertou: payload.acertou,
              },
            }));
          }}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-4">
        <button
          type="button"
          disabled={salvando || blocoSalvo || stats.feitas === 0}
          onClick={salvarBloco}
          className="rounded-md bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-900 disabled:opacity-50"
        >
          {salvando
            ? "Salvando…"
            : blocoSalvo
              ? "Bloco salvo"
              : "Finalizar bloco"}
        </button>
        {mensagem ? (
          <span className="text-sm text-zinc-600">{mensagem}</span>
        ) : null}
      </div>
    </div>
  );
}
