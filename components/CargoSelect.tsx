"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ESTRUTURA_STUDIO_PROMPT,
  GEMINI_STUDIO_URL,
} from "@/lib/editais/triagem-prompt";

type Cargo = {
  id: string;
  nome: string;
  nivel: string;
  selecionado: boolean;
};

export function CargoSelect({
  editalId,
  cargos,
  banca,
}: {
  editalId: string;
  cargos: Cargo[];
  banca?: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [textoCargoId, setTextoCargoId] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [copied, setCopied] = useState(false);

  const activeCargo = useMemo(
    () => cargos.find((c) => c.id === textoCargoId) ?? null,
    [cargos, textoCargoId],
  );

  const estruturaPrompt = useMemo(() => {
    if (!activeCargo) return ESTRUTURA_STUDIO_PROMPT;
    return `${ESTRUTURA_STUDIO_PROMPT}

Cargo: ${activeCargo.nome}
Nível: ${activeCargo.nivel}
Banca: ${banca ?? "não informada"}`;
  }, [activeCargo, banca]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(estruturaPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErro(
        "Não foi possível copiar. Selecione o texto da caixa e copie manualmente.",
      );
    }
  }

  async function importarTexto(cargoId: string) {
    setErro(null);
    setPending(cargoId);
    try {
      const res = await fetch(`/api/editais/${editalId}/cargo/from-json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cargoId, text: texto }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao importar a resposta");
      const dest =
        typeof json.redirectTo === "string"
          ? json.redirectTo
          : `/arvore?editalId=${editalId}&cargoId=${cargoId}`;
      router.push(dest);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-zinc-700">
        Confirmar cargo (etapa 2 — estruturação)
      </p>
      <ul className="space-y-2">
        {cargos.map((c) => (
          <li
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-sm text-zinc-800">
              {c.nome}{" "}
              <span className="text-zinc-500">
                ({c.nivel === "SUPERIOR" ? "Superior" : "Médio"})
              </span>
              {c.selecionado ? (
                <span className="ml-2 text-xs text-emerald-700">selecionado</span>
              ) : null}
            </span>
            <button
              type="button"
              disabled={!!pending}
              onClick={() => {
                setTextoCargoId(c.id);
                setErro(null);
                setTexto("");
              }}
              className="rounded-md border border-sky-300 bg-sky-50 px-2 py-1 text-xs text-sky-900 hover:bg-sky-100 disabled:opacity-50"
            >
              Estruturar com Gemini
            </button>
          </li>
        ))}
      </ul>

      {textoCargoId && activeCargo ? (
        <div className="space-y-3 rounded-lg border border-sky-200 bg-sky-50/50 p-3">
          <p className="text-sm font-medium text-zinc-800">
            Estrutura — {activeCargo.nome}
          </p>
          <ol className="list-decimal space-y-3 pl-5 text-xs text-zinc-700">
            <li>
              No{" "}
              <a
                href={GEMINI_STUDIO_URL}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-sky-800 underline underline-offset-2"
              >
                Gemini
              </a>
              , anexe o mesmo PDF do edital (+).
            </li>
            <li className="space-y-2">
              <p>Copie o código abaixo e cole na caixa principal do Gemini.</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  Código para o Gemini
                </p>
                <button
                  type="button"
                  onClick={copyPrompt}
                  className="rounded-md bg-sky-700 px-2 py-1 text-xs font-medium text-white hover:bg-sky-800"
                >
                  {copied ? "Copiado!" : "Copiar código"}
                </button>
              </div>
              <pre className="max-h-28 overflow-auto rounded border border-zinc-200 bg-white p-2 font-mono text-[11px] whitespace-pre-wrap text-zinc-700">
                {estruturaPrompt}
              </pre>
            </li>
            <li className="space-y-2">
              <p>Cole aqui o texto que o Gemini enviou.</p>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={7}
                placeholder="Cole aqui a resposta do Gemini…"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs"
              />
            </li>
          </ol>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!!pending || !texto.trim()}
              onClick={() => importarTexto(textoCargoId)}
              className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60"
            >
              {pending === textoCargoId ? "Importando…" : "Importar"}
            </button>
            <Link
              href="/editais"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
            >
              Ver provas
            </Link>
          </div>
        </div>
      ) : null}

      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
