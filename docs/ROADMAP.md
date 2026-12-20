# Roadmap

Living document. Update it whenever a phase or task changes state.
Legend: `[x]` done and verified, `[ ]` pending.

## Phase 1 - Project foundation and monorepo setup

- [x] Inspect workspace and toolchain (Node 22, pnpm 12, Git)
- [x] pnpm workspace configuration and root scripts
- [x] Shared TypeScript configs (`packages/config`)
- [x] `@hw/shared` with brand constants, role/locale types and utilities
- [x] `@hw/database` and `@hw/ai` package skeletons
- [x] Next.js 16 + React 19 + Tailwind CSS v4 web app
- [x] Marketing landing page with HW Chatbot brand identity
- [x] `GET /api/health` liveness endpoint
- [x] Vite + React widget library build (IIFE), Shadow DOM mounting, EN/AR defaults
- [x] ESLint 9 flat config + Prettier
- [x] Documentation set, `.env.example`, AGENTS.md
- [x] Verified: `pnpm typecheck`, `pnpm lint`, `pnpm build` all pass

## Phase 2 - Database schema, migrations, authentication and tenant security

- [x] SQL migrations: profiles, organizations, organization_members, platform_admins
- [x] SQL migrations: websites, chatbots, knowledge_sources/documents/chunks (pgvector column)
- [x] SQL migrations: conversations, messages, usage_logs, plans, subscriptions, api_keys
- [x] RLS helper functions and policies for every exposed table
- [x] Seed data (subscription plans; no fake customers or admins)
- [x] Supabase clients (browser, server cookie adapter, service-role) in `packages/database`
- [x] Auth flows implemented: register, login, logout, session refresh, password recovery, reset
- [x] Secure onboarding: organization RPC + first website + first chatbot
- [x] Protected dashboard routes (verified: `/dashboard` redirects to `/login` without a session)
- [x] RLS + cross-tenant isolation tests (PGlite harness, 12 tests passing)
- [x] Live Supabase verification: auth trigger, password sign-in, onboarding RPC, default plan,
      RLS isolation between two organizations, clean teardown
- [ ] Browser-level end-to-end test of the auth forms
- [ ] Local Supabase project and CLI configuration (optional when using a cloud project)
- [ ] Database types generated into `packages/database/types` (requires the database connection string)
- Gate: database connection string (`SUPABASE_DB_URL`) for CLI-driven migrations and type generation

Verification note: the schema was applied to PGlite with Supabase auth shims. Only the pgvector
column type/index and the storage bucket policies are simulated; all relational, trigger and RLS
behavior is exercised by real PostgreSQL. See [DECISIONS.md](DECISIONS.md).

## Phase 3 - Backend architecture and core APIs

- [ ] API conventions implemented (envelope, errors, request IDs)
- [ ] Zod schema registry in `@hw/shared`
- [ ] Organizations, members and roles API
- [ ] Websites API + widget identifier generation
- [ ] Chatbots API + configuration validation
- [ ] Conversations read API
- [ ] Analytics/usage read API
- [ ] Authorization matrix tests and API integration tests

## Phase 4 - AI integration and RAG engine

- [ ] OpenAI provider wrapper (Responses API + Embeddings) in `@hw/ai`
- [ ] Model names and limits from environment variables
- [ ] Retrieval: tenant-scoped vector search, optional hybrid keyword search
- [ ] Prompt builder with injection defenses and context formatting
- [ ] Streaming generation with error/timeout handling
- [ ] Conversation and usage persistence
- [ ] RAG retrieval and AI error-handling tests
- Gate: OpenAI API key

## Phase 5 - Knowledge base and secure ingestion pipeline

- [ ] Knowledge source CRUD UI/API and status reporting
- [ ] Job queue + separate ingestion worker
- [ ] URL crawler with SSRF protections, robots.txt, limits
- [ ] Sitemap parsing
- [ ] PDF/TXT upload, validation, private storage
- [ ] Manual text and FAQ sources
- [ ] Normalization, deduplication, configurable chunking, embedding
- [ ] Retry/reprocess/delete flows
- [ ] SSRF and ingestion tests

## Phase 6 - Independent embeddable chatbot widget

- [ ] Embed loader reading `data-widget-id` and fetching public config
- [ ] Streaming transport to the public chat API
- [ ] Public config and chat endpoints (origin-validated, rate limited)
- [ ] Widget session persistence and history
- [ ] Full theming, suggested questions, RTL/LTR, error states
- [ ] Widget integration test on an external test page

## Phase 7 - Functional client dashboard

- [ ] App shell, navigation, light/dark theme
- [ ] Overview with real metrics
- [ ] Websites, chatbots, knowledge base management screens
- [ ] Conversations list and detail
- [ ] Analytics with real charts
- [ ] Settings: organization, team, account, security, subscription
- [ ] Arabic/English interface support

## Phase 8 - Platform administrator dashboard

- [ ] Protected `/admin` area, server-side role verification
- [ ] Organizations list/detail/search, suspend/activate
- [ ] Plan management
- [ ] Platform analytics, failed jobs, system errors
- [ ] Audit logs

## Phase 9 - Usage management, hardening, testing and deployment

- [ ] Subscription limits enforced everywhere via configuration
- [ ] Usage metering and quota tests
- [ ] CSP/HSTS/header hardening, CORS policy
- [ ] Rate limiting backend
- [ ] Audit logging and redaction review
- [ ] Full test suite (unit, API, RLS, RAG, widget, e2e)
- [ ] CI pipeline
- [ ] Deployment docs and Vercel/Supabase configuration
- Gate: owner approval before deployment

## Known gates and external credentials

| Gate                    | Needed for                           |
| ----------------------- | ------------------------------------ |
| Supabase project keys   | Phase 2+ (local stack works without) |
| OpenAI API key          | Phase 4+                             |
| Vercel project          | Phase 9 deployment                   |
| Domain / CDN for widget | Phase 6+ production embed            |
