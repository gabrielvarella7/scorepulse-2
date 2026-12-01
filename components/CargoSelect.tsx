"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Cargo = {
  id: string;
  nome: string;
  nivel: string;
  selecionado: boolean;
};

export function CargoSelect({
  editalId,
  cargos,
}: {
  editalId: string;
  cargos: Cargo[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function selecionar(cargoId: string) {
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
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-zinc-700">
        Confirmar cargo (etapa 2 — estruturação da árvore)
      </p>
      <ul className="space-y-2">
        {cargos.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2">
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
              onClick={() => selecionar(c.id)}
              className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50 disabled:opacity-50"
            >
              {pending === c.id ? "Estruturando…" : "Confirmar"}
            </button>
          </li>
        ))}
      </ul>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
