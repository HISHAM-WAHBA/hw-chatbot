# HW Chatbot

Multi-tenant AI chatbot platform for businesses. Create AI support assistants trained on your own
website content, documents and FAQs, then embed them on any website with one script tag.

> Status: Phase 2 complete (pending browser-level auth test and generated database types) - the
> multi-tenant schema, RLS and authentication are verified against a live Supabase project. See
> [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Product overview

HW Chatbot is built as a SaaS platform rather than a single-site chatbot:

- **Organizations** own everything: websites, chatbots, knowledge, conversations and usage.
- **Websites** are the embedding targets; one website can host several chatbots.
- **Chatbots** are independently configurable (branding, language, tone, instructions, fallback).
- **Knowledge** comes from URLs, sitemaps, PDFs, TXT files, manual text and FAQ pairs, processed into
  embedded chunks for retrieval-augmented generation.
- **Visitors** talk to the chatbot through an embeddable widget; answers are grounded in the
  organization's knowledge and streamed from the server.
- **Administrators** manage every tenant from a separate platform admin area.

Arabic and English are supported throughout, including RTL layouts.

## Technology stack

| Layer        | Choice                                                               |
| ------------ | -------------------------------------------------------------------- |
| Monorepo     | pnpm workspaces, Node.js 22 LTS                                      |
| Web app      | Next.js 16 (App Router, Route Handlers), React 19, TypeScript strict |
| Styling      | Tailwind CSS v4 (CSS-first configuration)                            |
| Widget       | React + TypeScript, Vite library build, Shadow DOM isolation         |
| Database     | Supabase PostgreSQL + pgvector                                       |
| Auth         | Supabase Auth                                                        |
| File storage | Supabase Storage                                                     |
| AI           | OpenAI official SDK - Responses API + Embeddings API                 |
| Validation   | Zod (shared schemas) - introduced with the API layer                 |
| Tooling      | ESLint 9 (flat config), Prettier                                     |
| Deployment   | Vercel (web + APIs), Supabase (data), separate ingestion worker      |

## Repository structure

```
apps/
  web/            Next.js web application (marketing, dashboard, API routes)
  widget/         Embeddable chatbot widget (independent Vite build)
packages/
  ai/             AI provider abstraction, embeddings, retrieval, prompts, generation
  database/       Supabase clients, generated types, tenant-scoped data access
  shared/         Shared types, schemas, constants and utilities
  config/         Shared TypeScript configuration
supabase/
  migrations/     Versioned SQL migrations (Phase 2+)
  seed.sql        Local seed data
docs/             Architecture, database, API, security, roadmap, decisions
```

## Requirements

- Node.js >= 22
- pnpm 12 (`corepack enable pnpm`, or `npm install -g pnpm`)

## Local setup

```bash
git clone <repository-url>
cd "HW CHATBOT"
pnpm install
pnpm dev
```

The web app runs at http://localhost:3000. The widget preview runs separately with
`pnpm dev:widget` (Vite dev server).

No environment variables are required to boot the Phase 1 web app. Later phases add Supabase and
OpenAI configuration - see the section below.

## Environment variables

Create `apps/web/.env.local` (Next.js reads env files from the app directory) by copying the
template at the repository root: `Copy-Item .env.example apps/web/.env.local` on PowerShell. Never
commit real values.

| Variable                        | Scope  | Purpose                                       |
| ------------------------------- | ------ | --------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`           | public | Canonical web app URL                         |
| `NEXT_PUBLIC_WIDGET_CDN_URL`    | public | Where `widget.js` is served                   |
| `NEXT_PUBLIC_SUPABASE_URL`      | public | Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase anonymous key (RLS-protected)        |
| `SUPABASE_SERVICE_ROLE_KEY`     | server | Bypasses RLS - server only, never in browsers |
| `SUPABASE_JWT_SECRET`           | server | Token verification when needed                |
| `SUPABASE_STORAGE_BUCKET`       | server | Knowledge file bucket                         |
| `OPENAI_API_KEY`                | server | OpenAI access                                 |
| `OPENAI_CHAT_MODEL`             | server | Generation model (never hardcoded)            |
| `OPENAI_EMBEDDING_MODEL`        | server | Embedding model (never hardcoded)             |
| `OPENAI_EMBEDDING_DIMENSIONS`   | server | Vector dimensions, must match the DB column   |
| `INGESTION_WORKER_SECRET`       | server | Worker-to-API authentication                  |
| `CRON_SECRET`                   | server | Protects scheduled job endpoints              |

## Database setup

The schema lives in `supabase/migrations/` (Phase 2). With a database connection string:

```bash
supabase db push --db-url "postgresql://..."
```

Without one (for example, no Docker and no DB password), the combined SQL can be run once in the
Supabase SQL Editor: generate it from the migrations in filename order, then append `seed.sql`.

All schema changes must be committed as SQL migrations in `supabase/migrations/`. Row Level
Security is mandatory on exposed tables - see [`docs/SECURITY.md`](docs/SECURITY.md).

## Development commands

```bash
pnpm dev            # Next.js app (http://localhost:3000)
pnpm dev:widget     # widget dev preview
pnpm build          # production builds for all apps
pnpm typecheck      # TypeScript across the workspace
pnpm lint           # ESLint across the workspace
pnpm format         # Prettier write
pnpm format:check   # Prettier check
```

Health check: `GET http://localhost:3000/api/health` returns a small JSON payload with service
status, version and timestamp.

## Testing

The database layer has an automated suite (Phase 2):

```bash
pnpm --filter @hw/database test
```

It applies every SQL migration to PGlite (real PostgreSQL compiled to WASM) with a minimal Supabase
bootstrap (`auth.users`, `auth.uid()`, `anon` / `authenticated` / `service_role` roles) and asserts
tenant isolation, RLS behavior, role authorization, onboarding RPC and constraint integrity.
pgvector and the storage migration are simulated only where PGlite lacks the extensions.

The broader strategy (API integration, RAG, widget and end-to-end tests) is tracked in
[`docs/ROADMAP.md`](docs/ROADMAP.md).

## Deployment

Planned topology:

- **Web + APIs:** Vercel (Next.js).
- **Database, Auth, Storage:** Supabase.
- **Ingestion:** separate background worker deployment.

No deployment configuration is committed yet, and nothing is deployed from this repository without
owner approval.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [API design](docs/API.md)
- [Security model](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [Architecture decisions](docs/DECISIONS.md)
- [Agent instructions](AGENTS.md)

## License

Private and proprietary. All rights reserved.
