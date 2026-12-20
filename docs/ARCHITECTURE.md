# Architecture

Status: Phase 1 foundation implemented. Later sections describe the target architecture and are
marked with the phase that delivers them.

## 1. System context

HW Chatbot is a multi-tenant SaaS platform. Four human actors and three external systems interact:

| Actor / system    | Interaction                                                          |
| ----------------- | -------------------------------------------------------------------- |
| Visitor           | Talks to a chatbot through the embedded widget on a customer website |
| Organization user | Manages websites, chatbots, knowledge, conversations and billing     |
| Platform admin    | Manages all organizations, plans, usage, jobs and audit logs         |
| Ingestion worker  | Processes knowledge sources in the background                        |
| Supabase          | PostgreSQL + pgvector, Auth, Storage                                 |
| OpenAI            | Embeddings and response generation                                   |
| Customer website  | Hosts the widget script and validates widget origin                  |

## 2. Principles

1. **Tenant isolation at two layers.** Application authorization plus PostgreSQL Row Level
   Security. Neither layer is trusted alone.
2. **Thin edges, deep services.** Route handlers validate and authorize; business logic lives in
   feature services and shared packages.
3. **Untrusted by default.** Visitor messages, crawled pages, uploads and FAQs are data - never
   instructions.
4. **Provider abstraction.** AI vendor calls sit behind interfaces in `packages/ai`; model names come
   from environment variables.
5. **Server-only secrets.** The browser and widget bundle only ever receive public configuration.
6. **Modular monolith first.** One Next.js app, one widget, one worker. Split further only when a
   measured need appears.

## 3. Monorepo layout and dependencies

```
apps/web      ──► @hw/shared  @hw/database  @hw/ai
apps/widget   ──► @hw/shared
worker        ──► @hw/shared  @hw/database  @hw/ai          (Phase 5)
packages/*    ──► never import from apps/
```

- `apps/web` - marketing site, authentication, dashboard, platform admin, REST API, public widget
  API.
- `apps/widget` - framework-agnostic embeddable widget, built to a single IIFE file.
- `packages/shared` - pure TypeScript: types, Zod schemas, constants, utilities. No Node-only or
  browser-only side effects.
- `packages/database` - Supabase client factories, generated database types, tenant-scoped queries.
- `packages/ai` - provider abstraction, embeddings, retrieval, prompt construction, generation.
- `packages/config` - shared TypeScript base configurations.

Workspace packages export TypeScript source directly. The Next.js app transpiles them via
`transpilePackages`; Vite consumes them natively. There is no separate package build step in
development.

## 4. Runtime components

### 4.1 Web application (`apps/web`)

- Next.js App Router, Node.js runtime for all server logic.
- Server Components for data-heavy pages; Client Components only for interaction.
- Route Handlers under `src/app/api/`:
  - `/api/v1/*` - authenticated dashboard and admin API.
  - `/api/public/*` - widget-facing API, no dashboard auth assumptions.
  - `/api/health` - operational liveness probe (implemented).
- Supabase Auth sessions are managed server-side with cookie-based sessions.

### 4.2 Widget (`apps/widget`)

- React + TypeScript, bundled by Vite into `widget.js` (IIFE, all dependencies inlined).
- The host page loads one async script tag with a public widget ID.
- The widget mounts inside a Shadow DOM so host CSS cannot affect it and widget CSS cannot affect
  the host.
- It talks only to the public widget API - never to Supabase or OpenAI directly.

### 4.3 Ingestion worker (Phase 5)

Long-running ingestion is not done inside a single HTTP request. Sources are queued as jobs and the
worker performs crawling, extraction, chunking and embedding with retries and status reporting.
Deployed separately from the web app.

### 4.4 Data plane

- PostgreSQL with the `vector` extension (pgvector).
- Supabase Auth for identity; `profiles` mirrors user identity for application data.
- Supabase Storage for uploaded knowledge files (private buckets, signed access only).

## 5. Request flows

### 5.1 Authenticated dashboard request

```
Browser ──cookie session──► Next.js route handler
  1. resolve Supabase user from session
  2. load organization membership for the user
  3. authorize role for the action
  4. validate input (shared Zod schema)
  5. query through RLS-scoped client (or service client after explicit check)
  6. return typed response
```

Client-supplied `organizationId` values are never trusted; membership is always re-verified.

### 5.2 Widget chat (Phase 4/6)

```
Visitor ──► widget.js ──► POST /api/public/v1/chat
  1. validate public widget id
  2. validate Origin / Referer against the website's registered domains
  3. rate limit and abuse checks
  4. load chatbot config + resolve owning organization server-side
  5. embed the visitor message
  6. retrieve tenant-scoped knowledge chunks (vector + keyword)
  7. build a hardened system prompt with untrusted context
  8. call OpenAI Responses API and stream the answer
  9. persist conversation, messages, usage and cost metadata
```

### 5.3 Knowledge ingestion (Phase 5)

```
Dashboard ──► create knowledge source ──► enqueue job ──► worker
  extract ──► normalize ──► deduplicate ──► chunk ──► embed ──► store chunks
  every step updates source status; failures are retryable and reported
```

## 6. Multi-tenancy model

- `organizations` is the tenant root. Every tenant-owned table carries `organization_id`.
- `organization_members` maps users to organizations with a role:
  `organization_owner`, `organization_admin`, `organization_member`.
- `platform_admin` is a platform-level role, never granted from user-editable registration input.
- RLS policies derive the caller from `auth.uid()` and check membership via a `security definer`
  helper function.
- Background jobs use the service role and must scope every query explicitly by organization.

See [DATABASE.md](DATABASE.md) and [SECURITY.md](SECURITY.md) for details.

## 7. AI and RAG architecture (Phase 4)

```
packages/ai
  providers/    OpenAI client wrappers behind a provider interface
  embeddings/   embed text, batch, retry with backoff
  retrieval/    tenant-scoped vector + keyword search, reranking
  generation/   streaming Responses API calls, token limits
  prompts/      system prompt builders, context formatting, injection defenses
```

Key properties:

- Retrieved chunks are wrapped as reference material with source attribution, never spliced into
  the instruction region.
- The system prompt forbids revealing prompts, keys, configuration or other tenants' data.
- Answers must be grounded in retrieved context; when nothing relevant is found, the configured
  fallback is used.
- Conversation history is bounded to a configurable window.

## 8. Widget architecture (Phase 6)

```
widget.js
  ├─ loader: reads data-widget-id, validates, fetches public config
  ├─ mount: creates host element + Shadow DOM
  ├─ ui: launcher, panel, messages, streaming, RTL/LTR, theming
  ├─ state: open state, message history, session persistence
  └─ transport: streaming HTTP to the public API (no secrets in bundle)
```

The public widget ID identifies a chatbot. It is not an authentication credential; security comes
from origin validation, rate limiting and the fact that the public API exposes only public
behavior.

## 9. Deployment topology

```
                    ┌─────────────────────────┐
 Customer website ─►│ widget.js (static CDN)   │
                    └────────────┬────────────┘
                                 │ public API
┌───────────────┐    ┌───────────▼────────────┐    ┌──────────────┐
│ Browser app    │───►│ Vercel: Next.js web    │───►│ Supabase     │
│ (dashboard)    │    │ + API route handlers   │    │ Postgres/Auth│
└───────────────┘    └───────────┬────────────┘    │ Storage      │
                                 │                  └──────────────┘
                    ┌────────────▼────────────┐
                    │ Ingestion worker        │──► OpenAI API
                    │ (separate deployment)   │
                    └─────────────────────────┘
```

## 10. Observability, cost and limits

- Usage logs record messages, tokens and estimated cost per organization and chatbot.
- Plan limits (websites, chatbots, monthly messages, AI allowance, storage, team members) are
  configuration, not hardcoded constants.
- Errors are logged with request IDs and redacted sensitive values.
- Ingestion jobs expose status, attempt counts and failure reasons to the dashboard and admin area.

## 11. Current implementation state

Implemented in Phase 1:

- pnpm workspace with `apps/web`, `apps/widget` and four shared packages.
- Next.js 16 app with Tailwind CSS v4, a marketing landing page and `GET /api/health`.
- Vite widget library build with Shadow DOM mounting, bilingual defaults and a transport boundary.
- Shared brand constants, locale/direction helpers and role definitions.
- Strict TypeScript, ESLint flat config, Prettier, and passing typecheck/lint/build.

Not yet implemented: database schema, auth, APIs, AI integration, ingestion, dashboard, admin area,
tests. See [ROADMAP.md](ROADMAP.md).
