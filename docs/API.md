# API Design

Status: conventions defined; `GET /api/health` is implemented (Phase 1) and the authentication
flows exist as server-rendered pages + Server Actions (Phase 2). The versioned REST API surface is
built in Phase 3.

## 1. Conventions

- **Base path:** `/api/v1` for the authenticated platform API. Public widget traffic lives under
  `/api/public/v1` and never shares dashboard authentication assumptions.
- **Format:** JSON requests and responses (`application/json`), except streaming chat responses.
- **Auth:** Supabase session cookies for dashboard/admin endpoints; no API keys in browser code.
  The widget API is authenticated by public widget ID + origin validation + rate limiting, never by
  a secret embedded in the widget.
- **Tenant context:** the server derives the organization from the authenticated membership.
  Client-provided organization IDs are treated as a hint and re-verified.
- **Validation:** every request body, query and response is validated with shared Zod schemas.
- **Versioning:** breaking changes require a new version prefix; additive fields are allowed within
  a version.

## 2. Response format

Success:

```json
{
  "data": {},
  "meta": { "requestId": "..." }
}
```

Paginated lists:

```json
{
  "data": [],
  "meta": {
    "requestId": "...",
    "page": 1,
    "pageSize": 20,
    "total": 128,
    "hasNextPage": true
  }
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable summary",
    "details": [{ "path": "name", "message": "Required" }]
  },
  "meta": { "requestId": "..." }
}
```

Error responses never include stack traces, SQL, secrets or provider raw payloads.

## 3. Status codes

| Code | Meaning                                              |
| ---- | ---------------------------------------------------- |
| 200  | Success                                              |
| 201  | Resource created                                     |
| 204  | Deleted / no content                                 |
| 400  | Validation error                                     |
| 401  | Not authenticated                                    |
| 403  | Authenticated but not authorized                     |
| 404  | Not found (also used to hide cross-tenant existence) |
| 409  | Conflict (duplicate slug, domain, etc.)              |
| 422  | Semantically invalid input                           |
| 429  | Rate limited / quota exceeded                        |
| 500  | Unexpected server error                              |
| 503  | Dependency unavailable                               |

## 4. Pagination, sorting and filtering

- Cursor or page-based pagination per endpoint, documented when implemented; defaults
  `page=1`, `pageSize=20`, max `100`.
- Sorting via `sort` + `order=asc|desc` with an allowlist of sortable columns.
- Filtering via explicit, validated query parameters - never raw SQL fragments.

## 5. Implemented endpoints

### `GET /api/health`

Operational liveness probe. Not versioned, unauthenticated, dependency-free.

```json
{
  "status": "ok",
  "service": "hw-chatbot-web",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

Response headers include `Cache-Control: no-store`.

## 6. Planned endpoint catalog

Grouped by area; final paths are confirmed per phase.

### Authentication

Supabase Auth handles the primitives; the app adds onboarding.

- `POST /api/v1/auth/callback` - exchange OAuth/email link codes
- `POST /api/v1/onboarding` - create organization + first website + first chatbot
- `GET  /api/v1/me` - current profile and memberships

### Organizations

- `GET/PATCH /api/v1/organizations/:id`
- `GET/POST /api/v1/organizations/:id/members`
- `PATCH/DELETE /api/v1/organizations/:id/members/:userId`

### Websites

- `GET/POST /api/v1/websites`
- `GET/PATCH/DELETE /api/v1/websites/:id`
- `POST /api/v1/websites/:id/widget-id` - rotate public widget identifier

### Chatbots

- `GET/POST /api/v1/chatbots`
- `GET/PATCH/DELETE /api/v1/chatbots/:id`
- `POST /api/v1/chatbots/:id/toggle`

### Knowledge sources

- `GET/POST /api/v1/chatbots/:id/knowledge-sources`
- `GET/PATCH/DELETE /api/v1/knowledge-sources/:id`
- `POST /api/v1/knowledge-sources/:id/retry`
- `POST /api/v1/knowledge-sources/:id/reprocess`
- `POST /api/v1/knowledge-sources/:id/documents` - upload

### Conversations

- `GET /api/v1/conversations`
- `GET /api/v1/conversations/:id`
- `DELETE /api/v1/conversations/:id`

### Analytics and usage

- `GET /api/v1/analytics/overview`
- `GET /api/v1/analytics/usage`
- `GET /api/v1/usage`
- `GET /api/v1/subscriptions/plans`
- `GET /api/v1/subscriptions/current`

### Administration (platform admins only)

- `GET /api/v1/admin/organizations`
- `GET /api/v1/admin/organizations/:id`
- `POST /api/v1/admin/organizations/:id/suspend`
- `POST /api/v1/admin/organizations/:id/activate`
- `GET /api/v1/admin/plans` / `POST /api/v1/admin/plans`
- `GET /api/v1/admin/analytics`
- `GET /api/v1/admin/jobs`
- `GET /api/v1/admin/audit-logs`

### Public widget API

- `GET  /api/public/v1/widget/:widgetId/config` - public chatbot configuration (safely redacted)
- `POST /api/public/v1/chat` - streaming chat completion
- `POST /api/public/v1/chat/:conversationId/messages` - continue a conversation
- `POST /api/public/v1/feedback` - optional visitor feedback

Public responses never include organization internals, system prompts, model configuration or
knowledge source paths beyond a safe display label.

## 7. CORS

- Dashboard APIs: same-origin only.
- Public widget API: explicitly allowlisted origins derived from registered website domains,
  validated per request. Wildcard CORS with credentials is never used.

## 8. Rate limiting

Applied at the public chat endpoints and sensitive authenticated endpoints: per IP, per widget, per
organization. Limits are configuration and return `429` with `Retry-After`. Abuse protection is
documented in [SECURITY.md](SECURITY.md).

## 9. OpenAPI

A machine-readable specification will be generated/committed once the Phase 3 endpoints exist.
