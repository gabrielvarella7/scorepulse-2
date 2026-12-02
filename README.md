# ScorePulse 2.0

Gestão de estudos para concursos: triagem via **tutorial Gemini + colar/upload .txt**, árvore Matéria → Tópico → Assunto e blocos de questões.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma + PostgreSQL (local e Cursor hosting via `cursor-app.json`)
- Zod (schemas alinhados ao Prisma)
- Vercel AI SDK + `@ai-sdk/google` (`gemini-3.8-flash` padrão) — OpenAI opcional via `LLM_PROVIDER=openai`
- PDF helpers no backend (`pdf-parse` / bytes) para rotas LLM internas; UI de editais usa fluxo .txt

## Fluxo de edital (2 etapas)

1. **Triagem** — `/editais`: **Baixar .txt** do prompt → [gemini.google.com](https://gemini.google.com/) + PDF → Gemini deve **produzir/baixar um .txt** (não parede de texto) → **Anexar/colar .txt** (`POST /api/editais/from-json`).
2. **Estruturação** — no cargo: mesmo fluxo (`POST /api/editais/[id]/cargo/from-json`).

Os prompts exigem resposta como arquivo `.txt` baixável (sem markdown/prosa no chat).

## Como rodar

```bash
cp .env.example .env
# DATABASE_URL Postgres local; GOOGLE_GENERATIVE_AI_API_KEY só para rotas PDF/LLM
# (o fluxo tutorial colar/upload .txt não exige chave)
npm install
npx prisma migrate deploy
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
DATABASE_URL="postgresql://USER:PASS@127.0.0.1:5432/scorepulse?schema=public"
LLM_PROVIDER=gemini
GOOGLE_GENERATIVE_AI_API_KEY=sua_chave_aqui
GEMINI_MODEL=gemini-3.8-flash
LLM_PDF_MODE=auto
# OpenAI opcional:
# LLM_PROVIDER=openai
# OPENAI_API_KEY=...
# OPENAI_MODEL=gpt-4.1
```

No Cursor hosting, `DATABASE_URL` é injetada automaticamente (Postgres do app). Uploads vão para `/tmp` em produção.

- `LLM_PROVIDER` — `gemini` (padrão) ou `openai`.
- `GOOGLE_GENERATIVE_AI_API_KEY` — obrigatória com provider Gemini (AI Studio). Aceita chaves `AIza…` e as mais novas `AQ.A…`.
- `GEMINI_MODEL` — padrão `gemini-3.8-flash`.
- `LLM_PDF_MODE` — `auto` (Gemini: texto se der, bytes se escaneado), `text` ou `pdf`.
- `OPENAI_API_KEY` / `OPENAI_MODEL` — só se `LLM_PROVIDER=openai`.
- `API_DAS_QUESTOES_API_KEY` — opcional; com ela, `/questoes` usa a [API das Questões](https://www.apidasquestoes.com.br) (gabarito sob demanda). Sem chave, usa banco local / mock.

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
