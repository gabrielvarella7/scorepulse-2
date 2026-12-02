"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

type ChipGroup = {
  label: string;
  key: string;
  options: { value: string; label: string }[];
  exclusive?: boolean;
};

const CHIP_GROUPS: ChipGroup[] = [
  {
    label: "Tipo de questão",
    key: "tipo",
    exclusive: true,
    options: [
      { value: "certo_errado", label: "Certo e errado" },
      { value: "multipla", label: "Múltipla escolha" },
    ],
  },
  {
    label: "Incluir questões",
    key: "incluir",
    options: [
      { value: "anuladas", label: "Anuladas" },
      { value: "desatualizadas", label: "Desatualizadas" },
    ],
  },
  {
    label: "Questões",
    key: "escopo",
    exclusive: true,
    options: [
      { value: "todas", label: "Todas as questões" },
      { value: "ineditas", label: "Apenas inéditas" },
      { value: "sem_ineditas", label: "Não incluir inéditas" },
    ],
  },
];

const DROPDOWNS = [
  { key: "banca", label: "Banca" },
  { key: "instituicao", label: "Instituição" },
  { key: "cargo", label: "Cargo" },
  { key: "ano", label: "Ano" },
  { key: "carreira", label: "Carreira" },
  { key: "area", label: "Área de formação" },
  { key: "nivel", label: "Escolaridade" },
  { key: "dificuldade", label: "Dificuldade" },
] as const;

export function QuestoesFiltro({
  initial,
}: {
  initial?: {
    banca?: string;
    nivel?: string;
    ano?: string;
    materia?: string;
    assunto?: string;
    busca?: string;
  };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const [busca, setBusca] = useState(initial?.busca ?? "");
  const [fields, setFields] = useState({
    banca: initial?.banca ?? "",
    instituicao: "",
    cargo: "",
    ano: initial?.ano ?? "",
    carreira: "",
    area: "",
    nivel: initial?.nivel ?? "",
    dificuldade: "",
    materia: initial?.materia ?? "",
    assunto: initial?.assunto ?? "",
  });
  const [chips, setChips] = useState<Record<string, string[]>>({
    escopo: ["todas"],
  });

  const activeTags = useMemo(() => {
    const tags: { group: string; label: string; clear: () => void }[] = [];
    if (chips.escopo?.[0]) {
      const opt = CHIP_GROUPS.find((g) => g.key === "escopo")?.options.find(
        (o) => o.value === chips.escopo[0],
      );
      if (opt) {
        tags.push({
          group: "Questões",
          label: opt.label,
          clear: () => setChips((c) => ({ ...c, escopo: ["todas"] })),
        });
      }
    }
    if (fields.materia) {
      tags.push({
        group: "Disciplinas",
        label: fields.materia,
        clear: () => setFields((f) => ({ ...f, materia: "" })),
      });
    }
    if (fields.assunto) {
      tags.push({
        group: "Assuntos",
        label: fields.assunto,
        clear: () => setFields((f) => ({ ...f, assunto: "" })),
      });
    }
    if (fields.banca) {
      tags.push({
        group: "Banca",
        label: fields.banca,
        clear: () => setFields((f) => ({ ...f, banca: "" })),
      });
    }
    if (fields.nivel) {
      tags.push({
        group: "Escolaridade",
        label: fields.nivel,
        clear: () => setFields((f) => ({ ...f, nivel: "" })),
      });
    }
    if (fields.ano) {
      tags.push({
        group: "Ano",
        label: fields.ano,
        clear: () => setFields((f) => ({ ...f, ano: "" })),
      });
    }
    return tags;
  }, [chips, fields]);

  function toggleChip(group: ChipGroup, value: string) {
    setChips((prev) => {
      const current = prev[group.key] ?? [];
      if (group.exclusive) {
        return { ...prev, [group.key]: [value] };
      }
      if (current.includes(value)) {
        return { ...prev, [group.key]: current.filter((v) => v !== value) };
      }
      return { ...prev, [group.key]: [...current, value] };
    });
  }

  function limpar() {
    setBusca("");
    setFields({
      banca: "",
      instituicao: "",
      cargo: "",
      ano: "",
      carreira: "",
      area: "",
      nivel: "",
      dificuldade: "",
      materia: "",
      assunto: "",
    });
    setChips({ escopo: ["todas"] });
  }

  function filtrar() {
    const params = new URLSearchParams();
    const assuntoId = searchParams.get("assunto_id");
    if (assuntoId) params.set("assunto_id", assuntoId);
    const topico = searchParams.get("topico");
    if (topico && !fields.assunto) params.set("topico", topico);

    const map: Record<string, string | undefined> = {
      banca: fields.banca || undefined,
      nivel: fields.nivel || undefined,
      ano: fields.ano || undefined,
      materia: fields.materia || undefined,
      assunto: fields.assunto || undefined,
      busca: busca.trim() || undefined,
    };
    for (const [k, v] of Object.entries(map)) {
      if (v) params.set(k, v);
    }
    startTransition(() => {
      router.push(`/questoes?${params.toString()}`);
    });
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="relative min-w-[12rem] flex-1">
          <span className="sr-only">Pesquisar</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
            ⌕
          </span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-800 outline-none ring-sky-500 focus:bg-white focus:ring-2"
          />
        </label>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="relative">
          <span className="sr-only">Disciplina</span>
          <input
            value={fields.materia}
            onChange={(e) =>
              setFields((f) => ({ ...f, materia: e.target.value }))
            }
            placeholder="Disciplina"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm outline-none ring-sky-500 focus:bg-white focus:ring-2"
          />
          {fields.materia ? (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-sky-600 px-1.5 text-[10px] font-bold text-white">
              1
            </span>
          ) : null}
        </label>
        <label className="relative">
          <span className="sr-only">Assunto</span>
          <input
            value={fields.assunto}
            onChange={(e) =>
              setFields((f) => ({ ...f, assunto: e.target.value }))
            }
            placeholder="Assunto"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm outline-none ring-sky-500 focus:bg-white focus:ring-2"
          />
        </label>
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {DROPDOWNS.map((d) => (
          <label key={d.key} className="relative">
            <span className="sr-only">{d.label}</span>
            {d.key === "nivel" ? (
              <select
                value={fields.nivel}
                onChange={(e) =>
                  setFields((f) => ({ ...f, nivel: e.target.value }))
                }
                className="w-full appearance-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-700 outline-none ring-sky-500 focus:bg-white focus:ring-2"
              >
                <option value="">Escolaridade</option>
                <option value="MEDIO">Médio</option>
                <option value="SUPERIOR">Superior</option>
              </select>
            ) : (
              <input
                value={fields[d.key]}
                onChange={(e) =>
                  setFields((f) => ({ ...f, [d.key]: e.target.value }))
                }
                placeholder={d.label}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm outline-none ring-sky-500 focus:bg-white focus:ring-2"
              />
            )}
          </label>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {CHIP_GROUPS.map((group) => (
          <div
            key={group.key}
            className="flex flex-wrap items-center gap-2 text-sm"
          >
            <span className="mr-1 font-medium text-zinc-700">
              {group.label}:
            </span>
            {group.options.map((opt) => {
              const active = (chips[group.key] ?? []).includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleChip(group, opt.value)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    active
                      ? "border-sky-300 bg-sky-100 text-sky-800"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {activeTags.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
          {activeTags.map((t) => (
            <span
              key={`${t.group}-${t.label}`}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700"
            >
              <span className="font-medium text-zinc-500">{t.group}:</span>
              {t.label}
              <button
                type="button"
                onClick={t.clear}
                className="ml-1 text-zinc-400 hover:text-zinc-700"
                aria-label={`Remover ${t.label}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={limpar}
          className="text-sm text-zinc-500 hover:text-zinc-800"
        >
          Limpar filtro
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={filtrar}
          className="rounded-md bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
        >
          {pending ? "Filtrando…" : "Filtrar questões"}
        </button>
      </div>
    </section>
  );
}
