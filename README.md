# ScorePulse 2.0

Gestão de estudos para concursos: upload de edital (PDF), triagem/estruturação via Gemini, árvore Matéria → Tópico → Assunto e blocos de questões.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite (dev)
- Zod
- Vercel AI SDK + `@ai-sdk/google` (`gemini-2.5-flash`)
- pdf-parse (stub de extração)

## Como rodar

```bash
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
GOOGLE_GENERATIVE_AI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

A chave Gemini é necessária apenas quando a triagem/estruturação real for ligada; os stubs LLM funcionam sem ela.

## Rotas

| Rota | Descrição |
|------|-----------|
| `/` | Relatório / prioridades |
| `/editais` | Upload PDF + seleção de cargo |
| `/arvore` | Árvore com deep-link **Praticar** |
| `/questoes?assunto_id=&banca=&nivel=` | Bloco de questões + **Finalizar Bloco** |

APIs: `POST /api/editais`, `POST /api/editais/[id]/cargo`, `POST /api/blocos`, `GET /api/questoes`.
