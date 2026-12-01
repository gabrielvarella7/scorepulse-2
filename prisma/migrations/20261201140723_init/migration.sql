-- CreateTable
CREATE TABLE "Edital" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "titulo" TEXT NOT NULL,
    "banca" TEXT,
    "arquivoNome" TEXT NOT NULL,
    "arquivoPath" TEXT NOT NULL,
    "textoExtraido" TEXT,
    "status" TEXT NOT NULL DEFAULT 'triagem',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Cargo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "editalId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "selecionado" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Cargo_editalId_fkey" FOREIGN KEY ("editalId") REFERENCES "Edital" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Materia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cargoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "peso" REAL NOT NULL DEFAULT 1,
    "qtdQuestoes" INTEGER,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" TEXT NOT NULL DEFAULT 'IA',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Materia_cargoId_fkey" FOREIGN KEY ("cargoId") REFERENCES "Cargo" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Topico" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "materiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" TEXT NOT NULL DEFAULT 'IA',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Topico_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Assunto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "altaIncidencia" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "origem" TEXT NOT NULL DEFAULT 'IA',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Assunto_topicoId_fkey" FOREIGN KEY ("topicoId") REFERENCES "Topico" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BlocoExercicio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assuntoId" TEXT NOT NULL,
    "banca" TEXT,
    "nivel" TEXT,
    "totalQuestoes" INTEGER NOT NULL,
    "acertos" INTEGER NOT NULL,
    "erros" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BlocoExercicio_assuntoId_fkey" FOREIGN KEY ("assuntoId") REFERENCES "Assunto" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Questao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "enunciado" TEXT NOT NULL,
    "banca" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "ano" INTEGER,
    "gabarito" TEXT NOT NULL,
    "explicacao" TEXT,
    "fonteExternaId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Alternativa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questaoId" TEXT NOT NULL,
    "letra" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    CONSTRAINT "Alternativa_questaoId_fkey" FOREIGN KEY ("questaoId") REFERENCES "Questao" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QuestaoAssunto" (
    "questaoId" TEXT NOT NULL,
    "assuntoId" TEXT NOT NULL,

    PRIMARY KEY ("questaoId", "assuntoId"),
    CONSTRAINT "QuestaoAssunto_questaoId_fkey" FOREIGN KEY ("questaoId") REFERENCES "Questao" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuestaoAssunto_assuntoId_fkey" FOREIGN KEY ("assuntoId") REFERENCES "Assunto" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
