import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { NivelEscolaridade } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { extrairTextoPdfOpcional } from "@/lib/llm/pdf";
import {
  isInvalidLlmApiKeyError,
  missingLlmKeyHint,
} from "@/lib/llm/provider";
import { triarEditalPdf } from "@/lib/llm/triagem";

export const runtime = "nodejs";
export const maxDuration = 120;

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

    if (
      arquivo.type &&
      arquivo.type !== "application/pdf" &&
      !arquivo.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Envie um arquivo PDF (.pdf)" },
        { status: 400 },
      );
    }

    const bytes = Buffer.from(await arquivo.arrayBuffer());
    if (bytes.length === 0) {
      return NextResponse.json({ error: "PDF vazio" }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), "uploads");
    await mkdir(uploadsDir, { recursive: true });
    const safeName = arquivo.name.replace(/[^\w.\-]+/g, "_");
    const arquivoPath = path.join(uploadsDir, `${Date.now()}-${safeName}`);
    await writeFile(arquivoPath, bytes);

    // Caminho primário: PDF → texto/chunks → LLM (Gemini padrão / OpenAI)
    const triagem = await triarEditalPdf(bytes, arquivo.name);
    const textoExtraido = await extrairTextoPdfOpcional(bytes, arquivo.name);

    const edital = await prisma.edital.create({
      data: {
        titulo:
          (typeof tituloForm === "string" && tituloForm.trim()) ||
          triagem.titulo ||
          arquivo.name,
        banca: triagem.banca ?? null,
        arquivoNome: arquivo.name,
        arquivoPath,
        textoExtraido,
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
                peso: m.peso ?? 1,
                qtdQuestoes: m.qtdQuestoes ?? null,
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
    const hint = missingLlmKeyHint();
    const message = isInvalidLlmApiKeyError(err)
      ? `API key not valid. Please pass a valid API key. (${hint} — atualize o .env e reinicie npm run dev)`
      : err instanceof Error
        ? err.message
        : "Erro no upload";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
