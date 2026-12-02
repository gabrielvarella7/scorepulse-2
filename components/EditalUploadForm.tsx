"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function humanizeUploadError(raw: string): string {
  if (/Incorrect API key|invalid_api_key|API key not valid|API_KEY_INVALID/i.test(raw)) {
    if (/GOOGLE_GENERATIVE|Gemini|AI Studio/i.test(raw)) {
      return (
        "Chave Gemini inválida (GOOGLE_GENERATIVE_AI_API_KEY). " +
        "Atualize o .env e reinicie o `npm run dev`."
      );
    }
    return (
      "Chave OpenAI inválida (OPENAI_API_KEY). " +
      "Crie uma chave em https://platform.openai.com/api-keys, cole no .env " +
      "e reinicie o `npm run dev` (o Next só lê .env na inicialização)."
    );
  }
  if (/OPENAI_API_KEY não configurada/i.test(raw)) {
    return (
      "OPENAI_API_KEY não configurada no .env. " +
      "Defina a chave e reinicie o `npm run dev`."
    );
  }
  if (/GOOGLE_GENERATIVE_AI_API_KEY não configurada/i.test(raw)) {
    return (
      "GOOGLE_GENERATIVE_AI_API_KEY não configurada no .env. " +
      "Defina a chave (LLM_PROVIDER=gemini) e reinicie o `npm run dev`."
    );
  }
  return raw;
}

export function EditalUploadForm({
  llmLabel = "Gemini (gemini-3.8-flash)",
}: {
  llmLabel?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setOkMsg(null);
    setPending(true);
    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/editais", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha no upload");
      form.reset();
      const titulo =
        typeof json.titulo === "string" && json.titulo.trim()
          ? json.titulo
          : "Edital";
      const nCargos = Array.isArray(json.cargos) ? json.cargos.length : 0;
      setOkMsg(
        `${titulo}: triagem ok (${nCargos} cargo${nCargos === 1 ? "" : "s"}). Confirme abaixo — não use o bloco de demonstração (seed).`,
      );
      const id = typeof json.id === "string" ? json.id : null;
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
      const raw = err instanceof Error ? err.message : "Erro desconhecido";
      setErro(humanizeUploadError(raw));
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
        O PDF é enviado ao {llmLabel} para triagem: banca, cargos e matérias
        com peso. Depois escolha o cargo{" "}
        <span className="font-medium text-zinc-700">deste edital</span> para
        montar a árvore.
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
        placeholder="Nome do perfil de estudos (obrigatório — aparece em Provas)"
        required
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
      />
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      {okMsg && <p className="text-sm text-emerald-700">{okMsg}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? `Triagem com ${llmLabel}…` : "Enviar edital"}
      </button>
    </form>
  );
}
