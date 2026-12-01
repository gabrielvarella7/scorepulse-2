"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ExcluirEditalButton({
  editalId,
  titulo,
}: {
  editalId: string;
  titulo: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function onExcluir() {
    const ok = window.confirm(
      `Excluir a prova “${titulo}”? Essa ação remove cargos e conteúdo ligados a ela.`,
    );
    if (!ok) return;

    setErro(null);
    setPending(true);
    try {
      const res = await fetch(`/api/editais/${editalId}`, { method: "DELETE" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(body.error ?? "Falha ao excluir");
      }
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao excluir");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onExcluir}
        disabled={pending}
        className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:border-red-400 hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? "Excluindo…" : "Excluir prova"}
      </button>
      {erro ? <p className="text-xs text-red-600">{erro}</p> : null}
    </div>
  );
}
