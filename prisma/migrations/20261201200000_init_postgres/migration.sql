-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "NivelEscolaridade" AS ENUM ('MEDIO', 'SUPERIOR');

-- CreateEnum
CREATE TYPE "OrigemNo" AS ENUM ('IA', 'MANUAL');

-- CreateTable
CREATE TABLE "Edital" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "banca" TEXT,
    "arquivoNome" TEXT NOT NULL,
    "arquivoPath" TEXT NOT NULL,
    "textoExtraido" TEXT,
    "status" TEXT NOT NULL DEFAULT 'triagem',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Edital_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cargo" (
    "id" TEXT NOT NULL,
    "editalId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nivel" "NivelEscolaridade" NOT NULL,
    "selecionado" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cargo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Materia" (
    "id" TEXT NOT NULL,
    "cargoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "peso" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "qtdQuestoes" INTEGER,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" "OrigemNo" NOT NULL DEFAULT 'IA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Materia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Topico" (
    "id" TEXT NOT NULL,
    "materiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" "OrigemNo" NOT NULL DEFAULT 'IA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Topico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Assunto" (
    "id" TEXT NOT NULL,
    "topicoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "altaIncidencia" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" "OrigemNo" NOT NULL DEFAULT 'IA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Assunto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlocoExercicio" (
    "id" TEXT NOT NULL,
    "assuntoId" TEXT NOT NULL,
    "banca" TEXT,
    "nivel" "NivelEscolaridade",
    "totalQuestoes" INTEGER NOT NULL,
    "acertos" INTEGER NOT NULL,
    "erros" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlocoExercicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Questao" (
    "id" TEXT NOT NULL,
    "enunciado" TEXT NOT NULL,
    "banca" TEXT NOT NULL,
    "nivel" "NivelEscolaridade" NOT NULL,
    "ano" INTEGER,
    "gabarito" TEXT NOT NULL,
    "explicacao" TEXT,
    "fonteExternaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Questao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alternativa" (
    "id" TEXT NOT NULL,
    "questaoId" TEXT NOT NULL,
    "letra" TEXT NOT NULL,
    "texto" TEXT NOT NULL,

    CONSTRAINT "Alternativa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestaoAssunto" (
    "questaoId" TEXT NOT NULL,
    "assuntoId" TEXT NOT NULL,

    CONSTRAINT "QuestaoAssunto_pkey" PRIMARY KEY ("questaoId","assuntoId")
);

-- CreateIndex
CREATE INDEX "Cargo_editalId_idx" ON "Cargo"("editalId");

-- CreateIndex
CREATE INDEX "Materia_cargoId_idx" ON "Materia"("cargoId");

-- CreateIndex
CREATE INDEX "Topico_materiaId_idx" ON "Topico"("materiaId");

-- CreateIndex
CREATE INDEX "Assunto_topicoId_idx" ON "Assunto"("topicoId");

-- CreateIndex
CREATE INDEX "BlocoExercicio_assuntoId_idx" ON "BlocoExercicio"("assuntoId");

-- CreateIndex
CREATE INDEX "Alternativa_questaoId_idx" ON "Alternativa"("questaoId");

-- CreateIndex
CREATE UNIQUE INDEX "Alternativa_questaoId_letra_key" ON "Alternativa"("questaoId", "letra");

-- CreateIndex
CREATE INDEX "QuestaoAssunto_assuntoId_idx" ON "QuestaoAssunto"("assuntoId");

-- AddForeignKey
ALTER TABLE "Cargo" ADD CONSTRAINT "Cargo_editalId_fkey" FOREIGN KEY ("editalId") REFERENCES "Edital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Materia" ADD CONSTRAINT "Materia_cargoId_fkey" FOREIGN KEY ("cargoId") REFERENCES "Cargo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Topico" ADD CONSTRAINT "Topico_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assunto" ADD CONSTRAINT "Assunto_topicoId_fkey" FOREIGN KEY ("topicoId") REFERENCES "Topico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlocoExercicio" ADD CONSTRAINT "BlocoExercicio_assuntoId_fkey" FOREIGN KEY ("assuntoId") REFERENCES "Assunto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alternativa" ADD CONSTRAINT "Alternativa_questaoId_fkey" FOREIGN KEY ("questaoId") REFERENCES "Questao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestaoAssunto" ADD CONSTRAINT "QuestaoAssunto_questaoId_fkey" FOREIGN KEY ("questaoId") REFERENCES "Questao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestaoAssunto" ADD CONSTRAINT "QuestaoAssunto_assuntoId_fkey" FOREIGN KEY ("assuntoId") REFERENCES "Assunto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

