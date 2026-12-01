"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function EditalUploadForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setPending(true);
    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/editais", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha no upload");
      form.reset();
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4"
    >
      <h2 className="font-semibold text-zinc-900">Enviar edital (PDF)</h2>
      <p className="text-sm text-zinc-500">
        O PDF é enviado ao Gemini ({`gemini-2.5-flash`}) para triagem: banca,
        cargos e matérias com peso. Depois escolha o cargo para montar a árvore.
      </p>
      <input
        type="file"
        name="arquivo"
        accept="application/pdf,.pdf"
        required
        className="block w-full text-sm text-zinc-700 file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-1.5 file:text-sky-800"
      />
      <input
        type="text"
        name="titulo"
        placeholder="Título (opcional)"
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
      />
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Triagem com Gemini…" : "Enviar edital"}
      </button>
    </form>
  );
}
