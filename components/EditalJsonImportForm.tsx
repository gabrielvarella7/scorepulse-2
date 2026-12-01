"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  GEMINI_STUDIO_URL,
  TRIAGEM_STUDIO_PROMPT,
} from "@/lib/editais/triagem-prompt";

export function EditalJsonImportForm() {
  const router = useRouter();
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
      setErro("Não foi possível copiar. Selecione o texto da caixa e copie manualmente.");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setOkMsg(null);
    setNovoId(null);
    setPending(true);

    try {
      const tituloTrim = titulo.trim();
      if (!tituloTrim) {
        throw new Error(
          "Dê um nome ao perfil de estudos — não é opcional e será o nome em Provas.",
        );
      }

      const data = new FormData();
      data.set("json", texto);
      data.set("titulo", tituloTrim);

      const res = await fetch("/api/editais/from-json", {
        method: "POST",
        body: data,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Falha ao importar a resposta");
      setTexto("");
      setTitulo("");
      const n = Array.isArray(body.cargos) ? body.cargos.length : 0;
      const id = typeof body.id === "string" ? body.id : null;
      setNovoId(id);
      setOkMsg(
        `${body.titulo}: importado (${n} cargo${n === 1 ? "" : "s"}). Confirme o cargo abaixo.`,
      );
      router.replace(id ? `/?novo=${id}` : "/");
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
    <section className="space-y-5 rounded-xl border border-sky-200 bg-sky-50/40 p-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-sky-800">
          Como importar
        </p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900">
          Tutorial — PDF + Gemini
        </h2>
      </div>

      <ol className="list-decimal space-y-5 pl-5 text-sm text-zinc-700">
        <li>
          Baixe o PDF do edital no site da banca para o seu computador e
          lembre-se de onde salvou (pasta).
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
          , clique no botão <strong className="font-semibold text-zinc-900">+</strong>{" "}
          e selecione o edital que você acabou de baixar.
        </li>

        <li className="space-y-3">
          <p>
            Copie o código abaixo e cole lá no Gemini, na caixa principal de
            digitação.
          </p>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Código para o Gemini
              </p>
              <button
                type="button"
                onClick={copyPrompt}
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
              >
                {copied ? "Copiado!" : "Copiar código"}
              </button>
            </div>
            <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-200 bg-white p-3 font-mono text-xs leading-relaxed text-zinc-800 whitespace-pre-wrap">
              {TRIAGEM_STUDIO_PROMPT}
            </pre>
          </div>
        </li>

        <li className="space-y-3">
          <p>
            O texto que ele te enviou você copia e cola na caixa abaixo.
          </p>
          <form onSubmit={onSubmit} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Resposta do Gemini
              </span>
              <textarea
                required
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={10}
                placeholder="Cole aqui o texto que o Gemini enviou…"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-800"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-zinc-800">
                Dê um nome aqui para o seu perfil de estudos para essa prova{" "}
                <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: TJSP Analista — 2026"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
              />
              <span className="text-xs text-zinc-500">
                Não é opcional — será o nome que aparece em Provas.
              </span>
            </label>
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
                    href="/editais"
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                  >
                    Ver provas
                  </Link>
                </div>
              </div>
            )}
            <button
              type="submit"
              disabled={pending || !texto.trim() || !titulo.trim()}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-60"
            >
              {pending ? "Importando…" : "Importar"}
            </button>
          </form>
        </li>
      </ol>
    </section>
  );
}
