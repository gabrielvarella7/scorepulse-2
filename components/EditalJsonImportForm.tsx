"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  GEMINI_STUDIO_URL,
  TRIAGEM_PROMPT_FILENAME,
  TRIAGEM_STUDIO_PROMPT,
  TRIAGEM_TXT_EXAMPLE,
} from "@/lib/editais/triagem-prompt";

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function EditalJsonImportForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [titulo, setTitulo] = useState("");
  const [pending, setPending] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [novoId, setNovoId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(TRIAGEM_STUDIO_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErro("Não foi possível copiar. Use Baixar .txt.");
    }
  }

  async function onPickTxt(file: File | null) {
    if (!file) return;
    try {
      const content = await file.text();
      setTexto(content);
      setErro(null);
    } catch {
      setErro("Não foi possível ler o arquivo .txt.");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setOkMsg(null);
    setNovoId(null);
    setPending(true);

    try {
      const data = new FormData();
      data.set("json", texto);
      if (titulo.trim()) data.set("titulo", titulo.trim());

      const res = await fetch("/api/editais/from-json", {
        method: "POST",
        body: data,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Falha ao importar o .txt");
      setTexto("");
      setTitulo("");
      if (fileRef.current) fileRef.current.value = "";
      const n = Array.isArray(body.cargos) ? body.cargos.length : 0;
      const id = typeof body.id === "string" ? body.id : null;
      setNovoId(id);
      setOkMsg(
        `${body.titulo}: importado (${n} cargo${n === 1 ? "" : "s"}). Confirme o cargo abaixo ou veja o panorama.`,
      );
      router.replace(id ? `/editais?novo=${id}` : "/editais");
      router.refresh();
      if (id) {
        queueMicrotask(() => {
          document
            .getElementById(`edital-${id}`)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/40 p-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-sky-800">
          Fluxo principal
        </p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900">
          Tutorial: Baixar .txt → Gemini → Anexar/colar .txt
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-zinc-600">
          <li>
            <strong className="font-medium text-zinc-800">Baixar .txt</strong>{" "}
            do prompt abaixo.
          </li>
          <li>
            Abra o{" "}
            <a
              href={GEMINI_STUDIO_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-sky-800 underline underline-offset-2"
            >
              Gemini
            </a>
            , anexe o PDF do edital e o prompt .txt.
          </li>
          <li>
            Peça ao Gemini para <strong className="font-medium text-zinc-800">produzir/baixar um .txt</strong>{" "}
            (não uma parede de texto no chat).
          </li>
          <li>
            <strong className="font-medium text-zinc-800">Anexar/colar .txt</strong>{" "}
            da resposta aqui → Importar.
          </li>
        </ol>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-zinc-800">Prompt (Baixar .txt)</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTxt(TRIAGEM_PROMPT_FILENAME, TRIAGEM_STUDIO_PROMPT)
              }
              className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
            >
              Baixar .txt
            </button>
            <button
              type="button"
              onClick={copyPrompt}
              className="rounded-md border border-sky-300 bg-white px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-50"
            >
              {copied ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>
        <pre className="max-h-36 overflow-auto rounded-lg border border-zinc-200 bg-white p-3 text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap">
          {TRIAGEM_STUDIO_PROMPT}
        </pre>
        <details className="text-sm text-zinc-600">
          <summary className="cursor-pointer font-medium text-zinc-700">
            Exemplo de .txt esperado
          </summary>
          <pre className="mt-2 overflow-auto rounded-lg border border-zinc-200 bg-white p-3 text-xs whitespace-pre-wrap">
            {TRIAGEM_TXT_EXAMPLE}
          </pre>
        </details>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <p className="text-sm font-medium text-zinc-800">Anexar/colar .txt</p>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-600">Anexar arquivo .txt da resposta</span>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => onPickTxt(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-zinc-700 file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-1.5 file:text-sky-800"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-zinc-600">Ou colar o conteúdo do .txt</span>
          <textarea
            required
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={8}
            placeholder="Cole aqui o conteúdo do .txt gerado pelo Gemini…"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-800"
          />
        </label>
        <input
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Título do edital (opcional)"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        {okMsg && (
          <div className="space-y-2">
            <p className="text-sm text-emerald-700">{okMsg}</p>
            <div className="flex flex-wrap gap-2">
              {novoId ? (
                <a
                  href={`#edital-${novoId}`}
                  className="rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-50"
                >
                  Ir ao cargo
                </a>
              ) : null}
              <Link
                href="/"
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Ver panorama de estudos
              </Link>
            </div>
          </div>
        )}
        <button
          type="submit"
          disabled={pending || !texto.trim()}
          className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-60"
        >
          {pending ? "Importando…" : "Importar .txt"}
        </button>
      </form>
    </section>
  );
}
