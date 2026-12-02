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
  fonte?: "api" | "db" | "mock";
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
  const [gabaritos, setGabaritos] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const q of questoes) {
      if (q.gabarito) initial[q.id] = q.gabarito.toUpperCase();
    }
    return initial;
  });
  const [finalizado, setFinalizado] = useState(false);
  const [pending, setPending] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [resultado, setResultado] = useState({
    acertos: 0,
    erros: 0,
    total: questoes.length,
  });

  const precisaCorrigirViaApi = useMemo(
    () => questoes.some((q) => q.fonte === "api" || !q.gabarito),
    [questoes],
  );

  async function finalizar() {
    setPending(true);
    setMensagem(null);
    try {
      let acertos = 0;
      let erros = 0;
      const resolved = { ...gabaritos };

      if (precisaCorrigirViaApi) {
        const res = await fetch("/api/questoes/corrigir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ respostas }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Falha ao corrigir");
        acertos = json.acertos ?? 0;
        erros = json.erros ?? 0;
        const map = json.gabaritos as Record<
          string,
          { resposta: string | null; anulada: boolean }
        >;
        for (const [id, g] of Object.entries(map ?? {})) {
          if (g.resposta) resolved[id] = g.resposta;
        }
        setGabaritos(resolved);
        if (json.semGabarito > 0 || json.anuladas > 0) {
          setMensagem(
            `Corrigido: ${acertos}/${questoes.length} acertos` +
              (json.anuladas ? ` · ${json.anuladas} anulada(s)` : "") +
              (json.semGabarito
                ? ` · ${json.semGabarito} sem gabarito`
                : ""),
          );
        }
      } else {
        for (const q of questoes) {
          const g = resolved[q.id] ?? q.gabarito;
          if (respostas[q.id] === g) acertos += 1;
          else erros += 1;
        }
      }

      setResultado({ acertos, erros, total: questoes.length });

      if (!assuntoId) {
        setFinalizado(true);
        setMensagem(
          `Bloco finalizado (sem assunto_id — não salvo): ${acertos}/${questoes.length}.`,
        );
        return;
      }

      const res = await fetch("/api/blocos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assuntoId,
          banca: banca || null,
          nivel: nivel || null,
          totalQuestoes: questoes.length,
          acertos,
          erros,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao salvar bloco");
      setFinalizado(true);
      setMensagem(`Bloco salvo: ${acertos}/${questoes.length} acertos.`);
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
            {q.fonte === "api" ? " · API das Questões" : ""}
          </p>
          <p className="mt-2 whitespace-pre-wrap font-medium text-zinc-900">
            {q.enunciado}
          </p>
          <ul className="mt-3 space-y-2">
            {q.alternativas.map((a) => {
              const selected = respostas[q.id] === a.letra;
              const showGabarito = finalizado;
              const gab = gabaritos[q.id] || q.gabarito;
              const correta = Boolean(gab) && a.letra === gab;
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
          {pending ? "Corrigindo…" : "Finalizar Bloco"}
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
