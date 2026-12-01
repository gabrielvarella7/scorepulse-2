/** Seed demo edital from `prisma/seed.ts` — not a real Gemini upload. */
export function isEditalDemo(edital: {
  arquivoNome?: string | null;
  arquivoPath?: string | null;
  titulo?: string | null;
}): boolean {
  const nome = edital.arquivoNome?.toLowerCase() ?? "";
  const path = edital.arquivoPath?.toLowerCase() ?? "";
  const titulo = edital.titulo ?? "";
  return (
    nome === "edital-demo.pdf" ||
    path.endsWith("/edital-demo.pdf") ||
    path.endsWith("\\edital-demo.pdf") ||
    path === "uploads/edital-demo.pdf" ||
    /^edital demo\b/i.test(titulo)
  );
}
