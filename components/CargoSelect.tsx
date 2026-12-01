"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ESTRUTURA_PROMPT_FILENAME,
  ESTRUTURA_STUDIO_PROMPT,
  GEMINI_STUDIO_URL,
} from "@/lib/editais/triagem-prompt";

type Cargo = {
  id: string;
  nome: string;
  nivel: string;
  selecionado: boolean;
};

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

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
  const [jsonCargoId, setJsonCargoId] = useState<string | null>(null);
  const [jsonText, setJsonText] = useState("");
  const [copied, setCopied] = useState(false);

  const activeCargo = useMemo(
    () => cargos.find((c) => c.id === jsonCargoId) ?? null,
    [cargos, jsonCargoId],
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
      setErro("Não foi possível copiar o prompt.");
    }
  }

  async function selecionarViaApi(cargoId: string) {
    setErro(null);
    setPending(cargoId);
    try {
      const res = await fetch(`/api/editais/${editalId}/cargo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cargoId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao selecionar cargo");
      const dest =
        typeof json.redirectTo === "string"
          ? json.redirectTo
          : `/arvore?editalId=${editalId}&cargoId=${cargoId}`;
      router.push(dest);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro");
      setJsonCargoId(cargoId);
    } finally {
      setPending(null);
    }
  }

  async function importarJson(cargoId: string) {
    setErro(null);
    setPending(cargoId);
    try {
      const res = await fetch(`/api/editais/${editalId}/cargo/from-json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cargoId, text: jsonText }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao importar estrutura");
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
        Confirmar cargo (etapa 2 — estruturação da árvore)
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
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!!pending}
                onClick={() => {
                  setJsonCargoId(c.id);
                  setErro(null);
                }}
                className="rounded-md border border-sky-300 bg-sky-50 px-2 py-1 text-xs text-sky-900 hover:bg-sky-100 disabled:opacity-50"
              >
                Colar JSON
              </button>
              <button
                type="button"
                disabled={!!pending}
                onClick={() => selecionarViaApi(c.id)}
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50 disabled:opacity-50"
                title="Usa a API/LLM com o PDF salvo (opcional)"
              >
                {pending === c.id && jsonCargoId !== c.id
                  ? "Estruturando…"
                  : "API (opcional)"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {jsonCargoId && activeCargo ? (
        <div className="space-y-2 rounded-lg border border-sky-200 bg-sky-50/50 p-3">
          <p className="text-sm font-medium text-zinc-800">
            Estrutura via JSON — {activeCargo.nome}
          </p>
          <p className="text-xs text-zinc-600">
            Abra o{" "}
            <a
              href={GEMINI_STUDIO_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-sky-800 underline underline-offset-2"
            >
              Gemini (AI Studio)
            </a>
            , anexe o PDF, use o prompt curto (pouca alta incidência) e cole o
            JSON aqui.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={copyPrompt}
              className="rounded-md border border-sky-300 bg-white px-2 py-1 text-xs"
            >
              {copied ? "Copiado!" : "Copiar"}
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTxt(ESTRUTURA_PROMPT_FILENAME, estruturaPrompt)
              }
              className="rounded-md border border-sky-300 bg-white px-2 py-1 text-xs"
            >
              Baixar .txt
            </button>
          </div>
          <pre className="max-h-28 overflow-auto rounded border border-zinc-200 bg-white p-2 text-[11px] whitespace-pre-wrap text-zinc-700">
            {estruturaPrompt}
          </pre>
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={7}
            placeholder='{ "materias": [ ... ] }'
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!!pending || !jsonText.trim()}
              onClick={() => importarJson(jsonCargoId)}
              className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60"
            >
              {pending === jsonCargoId ? "Importando…" : "Importar árvore JSON"}
            </button>
            <Link
              href="/"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
            >
              Ver panorama
            </Link>
          </div>
        </div>
      ) : null}

      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
