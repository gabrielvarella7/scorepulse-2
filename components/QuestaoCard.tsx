"use client";

import { useState } from "react";

export type QuestaoCardData = {
  id: string;
  enunciado: string;
  banca: string;
  nivel: string;
  ano: number | null;
  gabarito: string;
  explicacao: string | null;
  alternativas: { letra: string; texto: string }[];
  fonte?: "api" | "db" | "mock";
  materia?: string | null;
  topico?: string | null;
  nomeProva?: string | null;
  textoAssociado?: string | null;
};

type Props = {
  questao: QuestaoCardData;
  index: number;
  onResolved?: (payload: {
    id: string;
    escolha: string;
    gabarito: string;
    acertou: boolean;
  }) => void;
};

export function QuestaoCard({ questao: q, index, onResolved }: Props) {
  const [escolha, setEscolha] = useState<string | null>(null);
  const [eliminadas, setEliminadas] = useState<Set<string>>(new Set());
  const [textoAberto, setTextoAberto] = useState(false);
  const [respondendo, setRespondendo] = useState(false);
  const [resolvida, setResolvida] = useState(false);
  const [gabarito, setGabarito] = useState(q.gabarito?.toUpperCase() || "");
  const [feedback, setFeedback] = useState<"certa" | "errada" | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function toggleEliminar(letra: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (resolvida) return;
    setEliminadas((prev) => {
      const next = new Set(prev);
      if (next.has(letra)) next.delete(letra);
      else next.add(letra);
      return next;
    });
  }

  async function responder() {
    if (!escolha || resolvida) return;
    setRespondendo(true);
    setErro(null);
    try {
      let gab = gabarito;
      if (!gab) {
        if (q.fonte === "api" || /^\d+$/.test(q.id)) {
          const res = await fetch(`/api/questoes/${q.id}/gabarito`);
          const json = await res.json();
          if (!res.ok) throw new Error(json.error ?? "Gabarito indisponível");
          gab = String(json.resposta ?? "").toUpperCase();
        } else if (q.gabarito) {
          gab = q.gabarito.toUpperCase();
        }
      }
      if (!gab) throw new Error("Gabarito indisponível para esta questão");
      const acertou = escolha === gab;
      setGabarito(gab);
      setFeedback(acertou ? "certa" : "errada");
      setResolvida(true);
      onResolved?.({ id: q.id, escolha, gabarito: gab, acertou });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao responder");
    } finally {
      setRespondendo(false);
    }
  }

  const breadcrumb = [q.materia, q.topico].filter(Boolean).join(" > ");

  return (
    <article className="rounded-xl border border-zinc-200 bg-white px-4 py-5 shadow-sm sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-zinc-600">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-zinc-300 bg-zinc-50 text-xs font-semibold text-zinc-700">
            {index}
          </span>
          <span className="font-mono text-xs text-zinc-500">Q{q.id}</span>
          {breadcrumb ? (
            <span className="truncate text-zinc-500">{breadcrumb}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {resolvida ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-700">
              ✓ Resolvida
            </span>
          ) : null}
        </div>
      </header>

      <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-sm text-zinc-500">
        {q.ano != null ? (
          <span>
            Ano: <span className="text-sky-600">{q.ano}</span>
          </span>
        ) : null}
        {q.ano != null && q.banca ? <span className="text-zinc-300">|</span> : null}
        {q.banca ? (
          <span>
            Banca: <span className="text-sky-600">{q.banca}</span>
          </span>
        ) : null}
        {(q.ano != null || q.banca) && q.nomeProva ? (
          <span className="text-zinc-300">|</span>
        ) : null}
        {q.nomeProva ? (
          <span>
            Prova: <span className="text-sky-600">{q.nomeProva}</span>
          </span>
        ) : null}
      </p>

      {q.textoAssociado ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setTextoAberto((v) => !v)}
            className="inline-flex items-center gap-1 text-sm font-medium text-sky-600 hover:text-sky-700"
          >
            Texto associado
            <span className="text-base leading-none">{textoAberto ? "−" : "+"}</span>
          </button>
          {textoAberto ? (
            <div className="mt-2 whitespace-pre-wrap rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-sm text-zinc-700">
              {q.textoAssociado}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-900">
        {q.enunciado}
      </div>

      <ul className="mt-5 space-y-3">
        {q.alternativas.map((a) => {
          const selected = escolha === a.letra;
          const eliminada = eliminadas.has(a.letra);
          const isCorrect = resolvida && gabarito === a.letra;
          const isWrongPick =
            resolvida && selected && gabarito && a.letra !== gabarito;

          let rowClass =
            "flex items-start gap-2 rounded-lg border border-transparent px-1 py-1.5";
          if (isCorrect) {
            rowClass =
              "flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-1 py-1.5";
          } else if (isWrongPick) {
            rowClass =
              "flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/50 px-1 py-1.5";
          } else if (selected && !resolvida) {
            rowClass =
              "flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/40 px-1 py-1.5";
          }

          let circleClass =
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-sky-500 text-sm font-semibold text-sky-600";
          if (isCorrect) {
            circleClass =
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-500 text-sm font-semibold text-white";
          } else if (isWrongPick) {
            circleClass =
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-red-500 bg-red-500 text-sm font-semibold text-white";
          } else if (selected && !resolvida) {
            circleClass =
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-sky-600 bg-sky-600 text-sm font-semibold text-white";
          }

          return (
            <li key={a.letra} className={rowClass}>
              <button
                type="button"
                aria-label={
                  eliminada
                    ? `Restaurar alternativa ${a.letra}`
                    : `Eliminar alternativa ${a.letra}`
                }
                disabled={resolvida}
                onClick={(e) => toggleEliminar(a.letra, e)}
                className="mt-1 shrink-0 text-zinc-400 hover:text-zinc-600 disabled:opacity-40"
                title="Eliminar alternativa"
              >
                ✂
              </button>
              <button
                type="button"
                disabled={resolvida || eliminada}
                onClick={() => {
                  if (eliminada || resolvida) return;
                  setEscolha(a.letra);
                }}
                className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-default"
              >
                <span className={circleClass}>
                  {isCorrect ? "✓" : isWrongPick ? "✕" : a.letra}
                </span>
                <span
                  className={`pt-1 text-[15px] leading-snug text-zinc-800 ${
                    eliminada ? "text-zinc-400 line-through" : ""
                  }`}
                >
                  {a.texto}
                  {isCorrect ? (
                    <span className="mt-1 block w-fit rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-700">
                      OPÇÃO CORRETA
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!escolha || resolvida || respondendo}
          onClick={responder}
          className="rounded-md bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {respondendo ? "Corrigindo…" : "Responder"}
        </button>
        {feedback === "certa" ? (
          <span className="text-sm font-medium text-emerald-600">Certa!</span>
        ) : null}
        {feedback === "errada" ? (
          <span className="text-sm font-medium text-red-600">
            Errada! Opção correta: {gabarito}
          </span>
        ) : null}
        {erro ? <span className="text-sm text-red-600">{erro}</span> : null}
      </div>

      {resolvida && q.explicacao ? (
        <p className="mt-3 text-sm text-zinc-600">{q.explicacao}</p>
      ) : null}
    </article>
  );
}
