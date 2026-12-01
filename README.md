# ScorePulse 2.0

Gestão de estudos para concursos: upload de edital (PDF), triagem/estruturação via Gemini, árvore Matéria → Tópico → Assunto e blocos de questões.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma + SQLite (dev)
- Zod (schemas alinhados ao Prisma)
- Vercel AI SDK + `@ai-sdk/google` (`gemini-2.5-flash`)
- PDF: bytes enviados **diretamente** ao Gemini (inline / File API) — `pdf-parse` só como fallback opcional de metadados

## Fluxo de edital (2 etapas Gemini)

1. **Triagem** (`POST /api/editais`) — PDF → Structured Outputs: banca, cargos (`MEDIO`|`SUPERIOR`), matérias com `peso` / `qtdQuestoes`.
2. **Estruturação** (`POST /api/editais/[id]/cargo`) — após confirmar o cargo: árvore Matéria → Tópico → Assunto (expansão de tópicos genéricos + `altaIncidencia`), persistência Prisma e redirect para `/arvore?editalId=…&cargoId=…`.

PDFs ficam em `uploads/` (gitignored); o caminho é salvo em `Edital.arquivoPath`.

## Como rodar

```bash
cp .env.example .env
# preencha GOOGLE_GENERATIVE_AI_API_KEY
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
GOOGLE_GENERATIVE_AI_API_KEY=sua_chave_aqui
GEMINI_MODEL=gemini-2.5-flash
```

- `GOOGLE_GENERATIVE_AI_API_KEY` — obrigatória para upload/triagem/estruturação reais.
- `GEMINI_MODEL` — padrão `gemini-2.5-flash`.

## Como testar com um PDF de edital

1. Configure a chave Gemini no `.env`.
2. `npm run dev` e abra `/editais`.
3. Envie um edital PDF real (ex.: edital Cebraspe/FCC com cargos e conteúdo programático).
4. Aguarde a triagem: a lista “Meus editais” mostra banca e cargos.
5. Clique em **Confirmar** no cargo desejado — a etapa 2 monta a árvore e redireciona para `/arvore?editalId=…&cargoId=…`.
6. Na árvore, use **Praticar** em um assunto para ir ao bloco de questões.

Sem a chave, o upload retorna erro pedindo `GOOGLE_GENERATIVE_AI_API_KEY`.

## Rotas

| Rota | Descrição |
|------|-----------|
| `/` | Relatório / prioridades |
| `/editais` | Upload PDF + seleção de cargo |
| `/arvore?editalId=&cargoId=` | Árvore com deep-link **Praticar** |
| `/questoes?assunto_id=&banca=&nivel=` | Bloco de questões + **Finalizar Bloco** |

APIs: `POST /api/editais`, `POST /api/editais/[id]/cargo`, `POST /api/blocos`, `GET /api/questoes`.
