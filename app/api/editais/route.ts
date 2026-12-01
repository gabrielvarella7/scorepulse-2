import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extrairTextoPdf } from "@/lib/llm/pdf";
import { triarEdital } from "@/lib/llm/triagem";
import { NivelEscolaridade } from "@prisma/client";

export async function GET() {
  const editais = await prisma.edital.findMany({
    orderBy: { createdAt: "desc" },
    include: { cargos: true },
  });
  return NextResponse.json(editais);
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const arquivo = form.get("arquivo");
    const tituloForm = form.get("titulo");

    if (!(arquivo instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo PDF obrigatório" },
        { status: 400 },
      );
    }

    const bytes = Buffer.from(await arquivo.arrayBuffer());
    const uploadsDir = path.join(process.cwd(), "uploads");
    await mkdir(uploadsDir, { recursive: true });
    const safeName = arquivo.name.replace(/[^\w.\-]+/g, "_");
    const arquivoPath = path.join(uploadsDir, `${Date.now()}-${safeName}`);
    await writeFile(arquivoPath, bytes);

    const texto = await extrairTextoPdf(bytes, arquivo.name);
    const triagem = await triarEdital(texto);

    const edital = await prisma.edital.create({
      data: {
        titulo:
          (typeof tituloForm === "string" && tituloForm.trim()) ||
          triagem.titulo ||
          arquivo.name,
        banca: triagem.banca ?? null,
        arquivoNome: arquivo.name,
        arquivoPath,
        textoExtraido: texto,
        status: "triagem",
        cargos: {
          create: triagem.cargos.map((c) => ({
            nome: c.nome,
            nivel:
              c.nivel === "MEDIO"
                ? NivelEscolaridade.MEDIO
                : NivelEscolaridade.SUPERIOR,
            materias: {
              create: c.materias.map((m, i) => ({
                nome: m.nome,
                peso: m.peso,
                qtdQuestoes: m.qtdQuestoes,
                ordem: i,
              })),
            },
          })),
        },
      },
      include: { cargos: { include: { materias: true } } },
    });

    return NextResponse.json(edital, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro no upload" },
      { status: 500 },
    );
  }
}
