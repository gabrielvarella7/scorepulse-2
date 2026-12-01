# ScorePulse 2.0

Gestão de estudos para concursos: upload de edital (PDF), triagem/estruturação via LLM (Gemini padrão), árvore Matéria → Tópico → Assunto e blocos de questões.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite (dev)
- Zod (schemas alinhados ao Prisma)
- Vercel AI SDK + `@ai-sdk/google` (`gemini-3.8-flash` padrão) — OpenAI opcional via `LLM_PROVIDER=openai`
- PDF: **texto extraído** com `pdf-parse` (trechos/chunks) para não estourar contexto (Gemini e OpenAI); `LLM_PDF_MODE=pdf` só para PDFs pequenos

## Fluxo de edital (2 etapas)

1. **Triagem** (`POST /api/editais`) — PDF → Structured Outputs: banca, cargos (`MEDIO`|`SUPERIOR`), matérias com `peso` / `qtdQuestoes`.
2. **Estruturação** (`POST /api/editais/[id]/cargo`) — após confirmar o cargo: árvore Matéria → Tópico → Assunto (expansão de tópicos genéricos + `altaIncidencia`), persistência Prisma e redirect para `/arvore?editalId=…&cargoId=…`.

PDFs ficam em `uploads/` (gitignored); o caminho é salvo em `Edital.arquivoPath`.

## Como rodar

```bash
cp .env.example .env
# preencha GOOGLE_GENERATIVE_AI_API_KEY (LLM_PROVIDER=gemini por padrão)
npm install
npx prisma migrate dev
npm run dev
```

Opcional (seed demo com edital, árvore e questões):

```bash
npx prisma db seed
```

Abra [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

Copie `.env.example` para `.env`:

```
DATABASE_URL="file:./dev.db"
LLM_PROVIDER=gemini
GOOGLE_GENERATIVE_AI_API_KEY=sua_chave_aqui
GEMINI_MODEL=gemini-3.8-flash
LLM_PDF_MODE=text
# OpenAI opcional:
# LLM_PROVIDER=openai
# OPENAI_API_KEY=...
# OPENAI_MODEL=gpt-4.1
```

- `LLM_PROVIDER` — `gemini` (padrão) ou `openai`.
- `GOOGLE_GENERATIVE_AI_API_KEY` — obrigatória com provider Gemini (AI Studio). Aceita chaves `AIza…` e as mais novas `AQ.A…`.
- `GEMINI_MODEL` — padrão `gemini-3.8-flash`.
- `LLM_PDF_MODE` — `text` (padrão; trechos/chunks) ou `pdf`.
- `OPENAI_API_KEY` / `OPENAI_MODEL` — só se `LLM_PROVIDER=openai`.

Após alterar o `.env`, **reinicie** `npm run dev` (Next só carrega env na inicialização).

## Como testar com um PDF de edital

1. Configure `GOOGLE_GENERATIVE_AI_API_KEY` no `.env` e reinicie o dev server.
2. `npm run dev` e abra `/editais`.
3. Envie um edital PDF real (ex.: edital Cebraspe/FCC com cargos e conteúdo programático).
4. Aguarde a triagem: a lista “Meus editais” mostra banca e cargos.
5. Clique em **Confirmar** no cargo desejado — a etapa 2 monta a árvore e redireciona para `/arvore?editalId=…&cargoId=…`.
6. Na árvore, use **Praticar** em um assunto para ir ao bloco de questões.

Sem a chave, o upload retorna erro pedindo `GOOGLE_GENERATIVE_AI_API_KEY` (ou `OPENAI_API_KEY` se o provider for openai).

## Rotas

| Rota | Descrição |
|------|-----------|
| `/` | Relatório / prioridades |
| `/editais` | Upload PDF + seleção de cargo |
| `/arvore?editalId=&cargoId=` | Árvore com deep-link **Praticar** |
| `/questoes?assunto_id=&banca=&nivel=` | Bloco de questões + **Finalizar Bloco** |

APIs: `POST /api/editais`, `POST /api/editais/[id]/cargo`, `POST /api/blocos`, `GET /api/questoes`.
