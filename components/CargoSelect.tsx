"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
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
  const fileRef = useRef<HTMLInputElement>(null);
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
      setErro("Não foi possível copiar. Use Baixar .txt.");
    }
  }

  async function onPickTxt(file: File | null) {
    if (!file) return;
    try {
      setTexto(await file.text());
      setErro(null);
    } catch {
      setErro("Não foi possível ler o arquivo .txt.");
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
      if (!res.ok) throw new Error(json.error ?? "Falha ao importar o .txt");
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
            <button
              type="button"
              disabled={!!pending}
              onClick={() => {
                setTextoCargoId(c.id);
                setErro(null);
                setTexto("");
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="rounded-md border border-sky-300 bg-sky-50 px-2 py-1 text-xs text-sky-900 hover:bg-sky-100 disabled:opacity-50"
            >
              Anexar/colar .txt
            </button>
          </li>
        ))}
      </ul>

      {textoCargoId && activeCargo ? (
        <div className="space-y-2 rounded-lg border border-sky-200 bg-sky-50/50 p-3">
          <p className="text-sm font-medium text-zinc-800">
            Estrutura via .txt — {activeCargo.nome}
          </p>
          <p className="text-xs text-zinc-600">
            <strong className="font-medium text-zinc-800">Baixar .txt</strong> do
            prompt →{" "}
            <a
              href={GEMINI_STUDIO_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-sky-800 underline underline-offset-2"
            >
              Gemini
            </a>{" "}
            + PDF → Gemini deve <strong className="font-medium text-zinc-800">produzir/baixar um .txt</strong>{" "}
            (não parede de texto) →{" "}
            <strong className="font-medium text-zinc-800">Anexar/colar .txt</strong>{" "}
            abaixo.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-700">Prompt (Baixar .txt)</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadTxt(ESTRUTURA_PROMPT_FILENAME, estruturaPrompt)
                }
                className="rounded-md bg-sky-700 px-2 py-1 text-xs font-medium text-white hover:bg-sky-800"
              >
                Baixar .txt
              </button>
              <button
                type="button"
                onClick={copyPrompt}
                className="rounded-md border border-sky-300 bg-white px-2 py-1 text-xs"
              >
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>
          </div>
          <pre className="max-h-28 overflow-auto rounded border border-zinc-200 bg-white p-2 text-[11px] whitespace-pre-wrap text-zinc-700">
            {estruturaPrompt}
          </pre>
          <p className="text-xs font-medium text-zinc-800">Anexar/colar .txt</p>
          <label className="block space-y-1">
            <span className="text-[11px] text-zinc-600">Anexar arquivo .txt da resposta</span>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,text/plain"
              onChange={(e) => onPickTxt(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-zinc-700 file:mr-2 file:rounded-md file:border-0 file:bg-sky-50 file:px-2 file:py-1 file:text-sky-800"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-zinc-600">Ou colar o conteúdo do .txt</span>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={7}
              placeholder="Cole aqui o conteúdo do .txt da árvore…"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!!pending || !texto.trim()}
              onClick={() => importarTexto(textoCargoId)}
              className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60"
            >
              {pending === textoCargoId ? "Importando…" : "Importar .txt"}
            </button>
            <Link
              href="/editais"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
            >
              Ver editais
            </Link>
          </div>
        </div>
      ) : null}

      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
