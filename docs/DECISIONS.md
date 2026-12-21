# Architecture Decision Records

Each entry records a decision, its context and consequences. Add new entries at the bottom; do not
rewrite history - supersede instead.

---

## ADR-001 - pnpm workspace monorepo

**Status:** Accepted (Phase 1)

**Context:** The platform needs a Next.js app, an independent widget bundle and shared code
(types, AI, database access) without duplication.

**Decision:** Use pnpm workspaces with `apps/*` and `packages/*`, Node.js 22 LTS and a single
lockfile.

**Consequences:** Shared code is consumed directly as TypeScript source. Apps own their build
pipelines. Strict dependency isolation (no phantom dependencies) comes for free with pnpm.

---

## ADR-002 - Next.js App Router with Node.js route handlers

**Status:** Accepted (Phase 1)

**Context:** We need server-rendered dashboard pages, REST endpoints, and a marketing site in one
deployable unit.

**Decision:** Next.js 16 App Router, React Server Components by default, Route Handlers for the API,
Node.js runtime for all business logic.

**Consequences:** One deployment on Vercel for web + API. Heavy or long-running work must move to a
worker instead of route handlers. Server-only modules are enforced by code organization and review.

---

## ADR-003 - Supabase for PostgreSQL, Auth and Storage

**Status:** Accepted (Phase 1; schema in Phase 2)

**Context:** We need managed Postgres with pgvector, authentication, and file storage for a SaaS
product.

**Decision:** Supabase provides Postgres + pgvector, Auth and Storage. SQL migrations are committed
to Git and applied with the Supabase CLI.

**Consequences:** RLS is a first-class part of the design. The service role key is a high-risk
secret restricted to server environments. Vendor coupling is contained behind
`packages/database`.

---

## ADR-004 - Defense in depth for tenant isolation (RLS + application checks)

**Status:** Accepted (Phase 1; implemented in Phase 2)

**Context:** A single missed `where organization_id = ...` would leak data across customers.

**Decision:** Enforce tenant scoping in the database with RLS and independently in the application
layer. Service-role usage requires explicit scoping. Cross-tenant tests are mandatory.

**Consequences:** Slightly more code per endpoint, but no single bug class can breach isolation.

---

## ADR-005 - Workspace packages export TypeScript source

**Status:** Accepted (Phase 1)

**Context:** Building every shared package to `dist/` on each change slows development.

**Decision:** Shared packages point `main`/`exports` at `src/index.ts`. Next.js uses
`transpilePackages`; Vite compiles them natively. Type checking runs per package with `tsc --noEmit`.

**Consequences:** Consumers must be bundlers that understand TS. If a non-bundler consumer appears
(worker with plain Node), it will use `tsx` or a build step for that package.

---

## ADR-006 - Tailwind CSS v4 with CSS-first configuration

**Status:** Accepted (Phase 1)

**Context:** The dashboard and marketing site need a consistent design system with minimal config
overhead.

**Decision:** Tailwind CSS v4 with `@import "tailwindcss"` and `@theme inline` tokens in
`globals.css`; no `tailwind.config.js`.

**Consequences:** Design tokens live in CSS. The PostCSS plugin `@tailwindcss/postcss` is required.
Brand tokens are defined once and reused.

---

## ADR-007 - Widget as a self-contained IIFE bundle in a Shadow DOM

**Status:** Accepted (Phase 1, completed Phase 6)

**Context:** The widget must work on arbitrary customer websites without React or build tooling, and
must not break their styles.

**Decision:** Build with Vite library mode to a single IIFE `widget.js` that bundles React. Mount
inside a Shadow DOM with styles injected as an inline string (`?inline`). Expose a transport
interface instead of coupling UI to the wire protocol.

**Consequences:** Bundle size is larger than a dependency-free widget but acceptable; host pages are
isolated. The public API contract is the only coupling to the backend.

---

## ADR-008 - OpenAI behind a provider abstraction, model names from environment

**Status:** Accepted (Phase 1; implemented in Phase 4)

**Context:** The AI provider may change, and model names change frequently.

**Decision:** `packages/ai` defines provider interfaces. OpenAI is the first implementation using
the Responses API for generation and the Embeddings API for retrieval. Model names and token limits
come from environment variables.

**Consequences:** No model strings scattered through the codebase. Swapping providers requires one
new adapter, not an app rewrite.

---

## ADR-009 - Job-based ingestion with a separate worker

**Status:** Accepted (Phase 1; implemented in Phase 5)

**Context:** Crawling and embedding can take minutes and must survive serverless timeouts.

**Decision:** Knowledge ingestion is queued as jobs processed by a separately deployed worker with
retries and status reporting. HTTP requests only create/enqueue sources.

**Consequences:** Operational complexity of a second deployment, but reliable ingestion and clean
failure reporting. The dashboard polls source status rather than long-running requests.

---

## ADR-010 - Public widget ID is an identifier, not a secret

**Status:** Accepted (Phase 1; implemented Phase 6)

**Context:** A widget ID is visible in every customer's page source, so it cannot authenticate.

**Decision:** Treat the widget ID as public identification. Security relies on registered-origin
validation, rate limiting, server-side config resolution and minimal public data exposure.

**Consequences:** The widget API must be resistant to abuse without a shared secret. Private keys
never appear in widget configuration.

---

## ADR-011 - Pinned toolchain majors, latest within supported ranges

**Status:** Accepted (Phase 1)

**Context:** Reproducible builds matter, but frameworks evolve quickly.

**Decision:** Pin the package manager (pnpm 12.30.1) and the major line of core tools
(TypeScript 5.9, ESLint 9), while taking the latest Next.js 16 / React 19 / Tailwind 4 / Vite 8
within their majors. Lockfile committed.

**Consequences:** Upgrades are deliberate, tested changes. ESLint 9 is on a deprecated line but is
the version supported by the current plugin ecosystem; a future ADR will cover the ESLint 10
migration.

---

## ADR-012 - Public widget identifier is per chatbot, not per website

**Status:** Accepted (Phase 2)

**Context:** The product brief mentions generating widget identifiers under website management, but
a website may host several chatbots and the embed snippet must identify one assistant.

**Decision:** `chatbots.public_widget_id` is the public identifier used by the embed script. The
website owns the domain and allowed origins; the chatbot owns the widget identity. Website detail
pages list each chatbot's installation snippet.

**Consequences:** Origin validation resolves chatbot -> website -> registered domains. Rotating a
widget ID affects one chatbot only. The ID remains an identifier, never an authentication secret.

---

## ADR-013 - Composite foreign keys enforce same-tenant relationships

**Status:** Accepted (Phase 2)

**Context:** Application bugs could otherwise attach a chatbot, source or conversation to a parent
owned by another organization, silently breaking tenant isolation.

**Decision:** Tenant-owned parents expose `unique (id, organization_id)`, and children reference
that pair (e.g. `chatbots (website_id, organization_id) -> websites (id, organization_id)`). The
database rejects cross-tenant links regardless of application code.

**Consequences:** A few extra unique indexes and slightly more verbose DDL, in exchange for
structural tenant integrity. Verified by a dedicated constraint test.

---

## ADR-014 - PGlite harness for RLS and schema tests

**Status:** Accepted (Phase 2)

**Context:** Row Level Security must be tested against a real database, but no Docker daemon or
Supabase CLI is available in the current environment.

**Decision:** Apply every SQL migration to PGlite (PostgreSQL in WASM) with a minimal Supabase
bootstrap: `auth.users`, `auth.uid()`, and `anon`/`authenticated`/`service_role` roles. Only
pgvector (column type replaced with `real[]`, HNSW index skipped) and the storage schema are
simulated. Tests switch roles and JWT claims exactly like Supabase does.

**Consequences:** Fast, offline, CI-friendly verification of constraints, triggers and RLS policies.
It is not a full Supabase substitute: auth flows and pgvector search must still be verified against a
real Supabase instance when one is available.

---

## ADR-015 - Authentication with Supabase SSR cookies and Server Actions

**Status:** Accepted (Phase 2)

**Context:** The app needs server-rendered protected pages and secure form handling without
exposing tokens to client code.

**Decision:** Use `@supabase/ssr` cookie sessions, Next.js Server Actions for auth mutations,
`proxy.ts` for session refresh and coarse redirects, and a protected layout that re-checks the user
server-side. Forms validate with shared Zod schemas.

**Consequences:** No secrets in the browser beyond the anon key; progressive enhancement; all
authorization is re-verified on the server. Runtime verification awaits a Supabase instance.

---

## ADR-016 - Platform administrators live in a dedicated table

**Status:** Accepted (Phase 2)

**Context:** Administrator rights must never be grantable from user-editable registration data.

**Decision:** `platform_admins` is a separate table referencing `profiles`, writable only with the
service role. It is exposed read-only through RLS (self or existing admin).

**Consequences:** A compromised profile update cannot escalate to platform admin. Granting the role
is an explicit operator action documented in `supabase/seed.sql`.

---

## ADR-017 - Free-first infrastructure and AI while bootstrapping

**Status:** Accepted (owner preference, Phase 2.5)

**Context:** The owner is bootstrapping with limited income and wants no paid subscriptions yet.

**Decision:** Prefer free tiers for every layer and revisit when revenue starts:
free hosting (Vercel Hobby / static CDN), Supabase Free, GitHub Free, and free LLM/embedding
providers (or a local embedding model) reached through the existing provider abstraction.
The OpenAI SDK stays the client interface where required, with `baseURL` configurable to any
OpenAI-compatible free endpoint. No paid service is added without explicit approval.

**Consequences:** Rate limits, quotas and occasional quality/latency trade-offs. Free
Supabase projects pause after inactivity and free LLM tiers throttle, so retries and graceful
degradation matter. Paid OpenAI can be enabled later by changing environment variables only.
