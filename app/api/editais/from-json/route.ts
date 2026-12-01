import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  parseTriagemJson,
  persistTriagemEdital,
  unwrapJsonText,
} from "@/lib/editais/persist-triagem";
import { getUploadsDir } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let jsonRaw: unknown;
    let titulo: string | undefined;
    let arquivo: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const jsonField = form.get("json");
      const tituloField = form.get("titulo");
      const fileField = form.get("arquivo");
      if (typeof jsonField !== "string" || !jsonField.trim()) {
        return NextResponse.json(
          { error: "Campo de texto obrigatório (cole o .txt da triagem)" },
          { status: 400 },
        );
      }
      jsonRaw = unwrapJsonText(jsonField);
      if (typeof tituloField === "string" && tituloField.trim()) {
        titulo = tituloField.trim();
      }
      if (fileField instanceof File && fileField.size > 0) {
        arquivo = fileField;
      }
    } else {
      const body = (await request.json()) as {
        json?: unknown;
        text?: string;
        titulo?: string;
      };
      if (typeof body.text === "string" && body.text.trim()) {
        jsonRaw = unwrapJsonText(body.text);
      } else if (body.json != null) {
        jsonRaw =
          typeof body.json === "string"
            ? unwrapJsonText(body.json)
            : body.json;
      } else {
        return NextResponse.json(
          { error: "Envie o texto da triagem" },
          { status: 400 },
        );
      }
      if (typeof body.titulo === "string" && body.titulo.trim()) {
        titulo = body.titulo.trim();
      }
    }

    if (!titulo) {
      return NextResponse.json(
        {
          error:
            "Nome do perfil de estudos obrigatório — será o nome na aba Provas.",
        },
        { status: 400 },
      );
    }

    const triagem = parseTriagemJson(jsonRaw);

    let arquivoNome = "import-json.json";
    let arquivoPath = "uploads/import-json.json";
    if (arquivo) {
      const uploadsDir = getUploadsDir();
      await mkdir(uploadsDir, { recursive: true });
      const safeName = arquivo.name.replace(/[^\w.\-]+/g, "_");
      arquivoNome = arquivo.name;
      arquivoPath = path.join(uploadsDir, `${Date.now()}-${safeName}`);
      await writeFile(
        arquivoPath,
        Buffer.from(await arquivo.arrayBuffer()),
      );
    }

    const edital = await persistTriagemEdital({
      triagem,
      titulo,
      arquivoNome,
      arquivoPath,
    });

    return NextResponse.json(edital, { status: 201 });
  } catch (err) {
    console.error(err);
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Texto inválido. Cole só o conteúdo estruturado do .txt da triagem." },
        { status: 400 },
      );
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error:
            "Texto fora do formato de triagem (banca, titulo, cargos[].nome/nivel/materias).",
          details: err.flatten(),
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao importar texto" },
      { status: 500 },
    );
  }
}
