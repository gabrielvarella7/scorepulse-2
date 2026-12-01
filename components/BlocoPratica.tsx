"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Alternativa = { letra: string; texto: string };
type Questao = {
  id: string;
  enunciado: string;
  banca: string;
  nivel: string;
  ano: number | null;
  gabarito: string;
  explicacao: string | null;
  alternativas: Alternativa[];
};

export function BlocoPratica({
  questoes,
  assuntoId,
  banca,
  nivel,
}: {
  questoes: Questao[];
  assuntoId?: string;
  banca?: string;
  nivel?: string;
}) {
  const router = useRouter();
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [finalizado, setFinalizado] = useState(false);
  const [pending, setPending] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const resultado = useMemo(() => {
    let acertos = 0;
    for (const q of questoes) {
      if (respostas[q.id] === q.gabarito) acertos += 1;
    }
    return { acertos, erros: questoes.length - acertos, total: questoes.length };
  }, [questoes, respostas]);

  async function finalizar() {
    if (!assuntoId) {
      setFinalizado(true);
      setMensagem("Bloco finalizado (sem assunto_id — não salvo).");
      return;
    }
    setPending(true);
    setMensagem(null);
    try {
      const res = await fetch("/api/blocos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assuntoId,
          banca: banca || null,
          nivel: nivel || null,
          totalQuestoes: resultado.total,
          acertos: resultado.acertos,
          erros: resultado.erros,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao salvar bloco");
      setFinalizado(true);
      setMensagem(
        `Bloco salvo: ${resultado.acertos}/${resultado.total} acertos.`,
      );
      router.refresh();
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : "Erro");
    } finally {
      setPending(false);
    }
  }

  if (questoes.length === 0) {
    return <p className="text-zinc-600">Nenhuma questão encontrada.</p>;
  }

  return (
    <div className="space-y-6">
      {questoes.map((q, idx) => (
        <article
          key={q.id}
          className="rounded-xl border border-zinc-200 bg-white p-4"
        >
          <p className="text-xs text-zinc-500">
            Questão {idx + 1} · {q.banca}
            {q.ano ? ` · ${q.ano}` : ""} · {q.nivel}
          </p>
          <p className="mt-2 font-medium text-zinc-900">{q.enunciado}</p>
          <ul className="mt-3 space-y-2">
            {q.alternativas.map((a) => {
              const selected = respostas[q.id] === a.letra;
              const showGabarito = finalizado;
              const correta = a.letra === q.gabarito;
              return (
                <li key={a.letra}>
                  <label
                    className={`flex cursor-pointer gap-2 rounded-lg border px-3 py-2 text-sm ${
                      selected ? "border-sky-500 bg-sky-50" : "border-zinc-200"
                    } ${
                      showGabarito && correta
                        ? "border-emerald-500 bg-emerald-50"
                        : ""
                    } ${
                      showGabarito && selected && !correta
                        ? "border-red-400 bg-red-50"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={a.letra}
                      disabled={finalizado}
                      checked={selected}
                      onChange={() =>
                        setRespostas((prev) => ({ ...prev, [q.id]: a.letra }))
                      }
                      className="mt-0.5"
                    />
                    <span>
                      <strong>{a.letra})</strong> {a.texto}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {finalizado && q.explicacao && (
            <p className="mt-3 text-sm text-zinc-600">{q.explicacao}</p>
          )}
        </article>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={
            pending ||
            finalizado ||
            Object.keys(respostas).length < questoes.length
          }
          onClick={finalizar}
          className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50"
        >
          {pending ? "Salvando…" : "Finalizar Bloco"}
        </button>
        {finalizado && (
          <span className="text-sm text-zinc-700">
            Resultado: {resultado.acertos} acertos · {resultado.erros} erros
          </span>
        )}
      </div>
      {mensagem && <p className="text-sm text-zinc-600">{mensagem}</p>}
    </div>
  );
}
