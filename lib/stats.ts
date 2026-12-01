export type BlocoAgg = {
  totalQuestoes: number;
  acertos: number;
};

export function taxaAcerto(blocos: BlocoAgg[]): number | null {
  const total = blocos.reduce((s, b) => s + b.totalQuestoes, 0);
  if (total === 0) return null;
  const acertos = blocos.reduce((s, b) => s + b.acertos, 0);
  return acertos / total;
}

export function formatPercent(rate: number | null): string {
  if (rate === null) return "—";
  return `${Math.round(rate * 100)}%`;
}

/**
 * Prioridade sugerida: peso da matéria × (alta incidência) × (taxa < 0.7).
 * Maior valor = estudar primeiro.
 */
export function prioridadeEstudo(opts: {
  peso: number;
  altaIncidencia: boolean;
  taxa: number | null;
}): number {
  const { peso, altaIncidencia, taxa } = opts;
  const gap = taxa === null ? 1 : Math.max(0, 0.7 - taxa);
  const incidencia = altaIncidencia ? 1.5 : 1;
  return peso * incidencia * (gap + 0.1);
}
