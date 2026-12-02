import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { persistTriagemEdital } from "@/lib/editais/persist-triagem";
import { extrairTextoPdfOpcional } from "@/lib/llm/pdf";
import {
  isInvalidLlmApiKeyError,
  missingLlmKeyHint,
} from "@/lib/llm/provider";
import { triarEditalPdf } from "@/lib/llm/triagem";
import { getUploadsDir } from "@/lib/uploads";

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
    const titulo =
      typeof tituloForm === "string" && tituloForm.trim()
        ? tituloForm.trim()
        : "";

    if (!titulo) {
      return NextResponse.json(
        {
          error:
            "Título da prova obrigatório — é o nome que aparece na aba Provas.",
        },
        { status: 400 },
      );
    }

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

    const uploadsDir = getUploadsDir();
    await mkdir(uploadsDir, { recursive: true });
    const safeName = arquivo.name.replace(/[^\w.\-]+/g, "_");
    const arquivoPath = path.join(uploadsDir, `${Date.now()}-${safeName}`);
    await writeFile(arquivoPath, bytes);

    // Opcional: PDF → LLM (Gemini/OpenAI). Preferir /from-json no fluxo principal.
    const triagem = await triarEditalPdf(bytes, arquivo.name);
    const textoExtraido = await extrairTextoPdfOpcional(bytes, arquivo.name);

    const edital = await persistTriagemEdital({
      triagem,
      titulo,
      arquivoNome: arquivo.name,
      arquivoPath,
      textoExtraido,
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
