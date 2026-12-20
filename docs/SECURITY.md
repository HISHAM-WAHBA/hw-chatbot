# Security Model

Status: Phase 2 - multi-tenant schema, RLS policies and authentication flows are implemented.
Controls marked "(planned)" are delivered in later phases and tracked in [ROADMAP.md](ROADMAP.md).

Security is a core product requirement. This document describes assets, threats and the controls
that protect them.

## 1. Assets

1. Tenant business data: websites, chatbots, knowledge documents, conversations.
2. Credentials: Supabase service role key, OpenAI API key, JWT/worker secrets.
3. User accounts and organization membership.
4. Platform integrity: usage accounting, plan limits, audit history.
5. End users' conversation content.

## 2. Threat model (summary)

| Threat                            | Impact   | Primary controls                                            |
| --------------------------------- | -------- | ----------------------------------------------------------- |
| Cross-tenant data access          | Critical | RLS + server-side membership checks + tests                 |
| Privilege escalation              | Critical | Role checks server-side, admin role not self-assignable     |
| Secret leakage to browser         | Critical | Server-only env vars, bundle review, redaction              |
| Prompt injection via content      | High     | Context isolation, hardened system prompts, no tools        |
| SSRF through URL ingestion        | High     | Scheme/DNS/IP/redirect validation, limits                   |
| Malicious uploads                 | High     | MIME + size validation, sandboxed parsing, storage policies |
| Widget abuse / cost exhaustion    | High     | Origin validation, rate limits, quotas                      |
| XSS in widget or dashboard        | High     | React escaping, sanitized markdown, Shadow DOM              |
| Credential stuffing / brute force | Medium   | Supabase Auth protections, rate limits                      |
| Data exposure in logs/errors      | Medium   | Redaction, safe error envelopes                             |
| CSRF on cookie-auth endpoints     | Medium   | SameSite cookies, origin checks, no GET mutations           |

## 3. Tenant isolation

- Every tenant-owned table has `organization_id` and RLS enabled.
- Server code resolves the caller's membership from the session; a client-supplied organization ID
  is only a lookup hint and is verified.
- Service-role clients (background jobs, admin operations) must explicitly scope queries.
- Cross-tenant "not found" responses use `404`, not `403`, to avoid existence leaks.
- Acceptance test: two organizations; A must not read, modify or delete any private resource of B
  through API or direct database access.

## 4. Authentication

- Supabase Auth: email/password (with verification), OAuth where enabled, secure session cookies,
  refresh rotation, logout invalidation, password recovery.
- Protected routes check the session server-side on every request; middleware alone is not a
  security boundary.
- Administrator access is verified server-side against a non-user-editable role source.
- Registration fields can never grant `platform_admin` or organization ownership of another tenant.

## 5. Authorization

Roles: `platform_admin`, `organization_owner`, `organization_admin`, `organization_member`.
Permissions are checked in the service layer (not only hidden in the UI). Ownership transfers and
member removal require owner-level rights.

## 6. Input and output handling

- All external input validated with shared Zod schemas at the boundary.
- Parameterized queries only (Supabase client / SQL with bind parameters).
- React escaping for output; markdown rendered through a sanitizer allowlist.
- File names, URLs and user text are length-limited and normalized.
- Responses and logs redact secrets and internal identifiers.

## 7. Secrets management

- `.env.local` locally; Vercel/Supabase environment settings in deployment.
- Only `NEXT_PUBLIC_*` values reach the browser, and only non-secret configuration.
- The widget bundle is audited to contain no backend credentials.
- `.env.example` holds names and placeholders only.
- Logs must never print keys, tokens, full request headers or raw provider payloads.

## 8. Ingestion security (Phase 5)

URL fetching is a classic SSRF sink. Mandatory controls:

1. Allow only `http`/`https`.
2. Resolve DNS and reject loopback, private ranges, link-local, multicast and cloud metadata
   addresses (for example `169.254.169.254`), for IPv4 and IPv6.
3. Re-validate every redirect hop, not just the initial URL.
4. Enforce max redirects, response size, content type allowlist, crawl depth, page count and total
   processing time.
5. Respect `robots.txt` where applicable.
6. Extract text safely (no script execution) and treat content as untrusted data.
7. Uploads: validate MIME by content, enforce size limits, store privately, parse in the worker with
   resource limits, never execute content.

## 9. AI security

- Retrieved context and visitor messages are untrusted data, clearly delimited from instructions.
- System prompts forbid revealing prompts, configuration, keys or other tenants' data.
- No tool/function execution for the chatbot in the MVP, limiting injection blast radius.
- Output is bounded by token limits; streaming errors are handled without leaking internals.
- Retrieval is tenant-filtered before similarity ordering.
- Knowledge content may attempt prompt injection - the answer must still be grounded and the
  assistant must refuse to change its role or disclose internals.

## 10. Widget security

- Public widget ID is an identifier, not a secret.
- Requests are validated against the website's registered domains (Origin/Referer) and rate
  limited per IP and per widget.
- The widget talks only to the public API; no Supabase or OpenAI credentials exist in the bundle.
- Shadow DOM isolates styles; injected content is rendered as text, not raw HTML.
- Widget configuration responses expose only public fields.

## 11. Transport and headers

- HTTPS everywhere in production.
- Baseline headers already applied to the web app: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`,
  `Permissions-Policy` restriction, and no `X-Powered-By`.
- Content-Security-Policy, HSTS and widget CDN headers are added during hardening (Phase 9),
  tested against the real Next.js output before enforcement.
- Dashboard CORS: same-origin. Widget API: origin allowlist, never wildcard with credentials.

## 12. Rate limiting and abuse

Per-IP, per-widget and per-organization limits on public chat; limits on auth-sensitive endpoints.
Quotas from the subscription plan are enforced server-side. `429` responses include `Retry-After`.
Backoff is applied to provider calls; non-idempotent operations are never blindly retried.

## 13. Data protection

- Private storage buckets with signed URLs after authorization.
- Least-privilege database roles; service role only in server runtimes.
- Retention and deletion policies for conversations and uploaded content (Phase 2/9).
- Backups and point-in-time recovery handled by Supabase plan configuration.

## 14. Audit logging (Phase 8/9)

Auth events, role changes, organization suspension, plan changes, knowledge source deletions and
admin actions are recorded with actor, action, target, timestamp and request ID - with secrets
redacted.

## 15. Security testing

- RLS and cross-tenant tests against a real database.
- Authorization matrix tests per role.
- SSRF test corpus for the ingestion fetcher.
- Prompt-injection regression fixtures for the RAG pipeline.
- Widget origin-validation tests.
- Dependency and secret scanning in CI (Phase 9).

## 16. Open items

- CSP rollout strategy (nonce/hash with Next.js).
- Rate-limit backend choice (in-memory is insufficient on serverless; likely Redis/Upstash or
  provider-native limits).
- Encryption strategy for any stored third-party credentials.

## 17. Phase 2 verification evidence

- Nine versioned migrations define the schema, tenant-scoped composite foreign keys, RLS helper
  functions (pinned empty `search_path`), policies, onboarding RPC and protection triggers.
- RLS is enabled on all 15 public tables; a test asserts none is missing it.
- 12 automated tests run the real migrations against PostgreSQL (PGlite) with Supabase auth shims:
  - organization visibility is membership-scoped;
  - nine tenant-owned tables leak no rows across organizations;
  - cross-tenant insert/update/delete attempts are denied;
  - `anon` has no tenant access and `service_role` bypasses RLS as expected;
  - members can read but not manage; admins manage; admins cannot mint owners;
  - platform admins read across tenants but cannot modify membership;
  - profiles are visible only to self and teammates;
  - onboarding RPC creates the organization, owner membership and default subscription;
  - the last owner cannot be removed;
  - composite FKs reject cross-tenant parents; widget IDs and payload checks are enforced;
  - knowledge documents/chunks are read-only to dashboard users.
- Protected routes fail closed: `/dashboard` returns `307` to `/login` without a session.
- Auth forms validate with shared Zod schemas; password reset responses never reveal whether an
  account exists.

### Live Supabase verification (Phase 2)

Run against the project's cloud instance with temporary users, then cleaned up:

- service role reads subscription plans (`starter`, `professional`, `business`);
- creating an auth user fires the profile trigger;
- password sign-in works for two independent users;
- the onboarding RPC created two organizations and assigned the Starter subscription;
- an owner created a website and chatbot through RLS-protected writes;
- cross-tenant read, update and insert were denied;
- `anon` saw zero tenant rows;
- deleting the organizations cascaded all tenant rows and the test users were removed.

The Next.js production server was also started with the real keys: `/login` and `/register`
returned `200`, and `/dashboard` returned `307` to `/login?next=/dashboard`.
