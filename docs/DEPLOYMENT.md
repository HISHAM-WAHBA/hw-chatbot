# Deployment

Current production alias: **https://hw-chatbot.vercel.app** (Vercel project `hw-chatbot`, connected
to GitHub `HISHAM-WAHBA/hw-chatbot`, Root Directory `apps/web`).

Target topology: **GitHub** (source) -> **Vercel** (Next.js web + API) + **Supabase** (database,
auth, storage) + a separate ingestion worker later.

## 1. Push to GitHub

The local repository is already committed on `main`. Create an **empty** repository on GitHub
(no README, no .gitignore), then:

```bash
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

Authentication uses Git Credential Manager (already configured on this machine) - a browser
prompt may appear on first push.

## 2. Import into Vercel

1. Vercel Dashboard -> **Add New -> Project -> Import Git Repository**.
2. Select the repository.
3. **Root Directory: `apps/web`** (important - this is a pnpm monorepo).
4. Framework preset: **Next.js** (auto-detected). Leave build/install commands on their defaults;
   Vercel detects `pnpm-lock.yaml` at the repository root and installs the whole workspace.
5. Node.js version: 22.x if prompted.
6. Do not deploy yet - add environment variables first.

## 3. Environment variables (Vercel -> Project -> Settings -> Environment Variables)

| Name                            | Environments        | Value                                                |
| ------------------------------- | ------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Production, Preview | `https://<project-ref>.supabase.co`                  |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview | publishable key                                      |
| `NEXT_PUBLIC_APP_URL`           | Production          | `https://<your-vercel-domain>`                       |
| `SUPABASE_SERVICE_ROLE_KEY`     | Production only     | secret key - add only when a server feature needs it |

`NEXT_PUBLIC_*` values are embedded in the browser bundle at build time: they are never secrets.
The service-role key must never be exposed to the client.

Local values live in `apps/web/.env.local`, which is gitignored.

## 4. Configure Supabase Auth URLs

Supabase Dashboard -> **Authentication -> URL Configuration**:

- **Site URL:** `https://<your-vercel-domain>`
- **Redirect URLs:**
  - `https://<your-vercel-domain>/auth/callback`
  - `http://localhost:3000/auth/callback` (local development)

Without this, email confirmation, magic links and password reset links will fail.

## 5. Deploy

Trigger the first deployment from the Vercel dashboard (or push a commit). After the first
deploy, set `NEXT_PUBLIC_APP_URL` to the final domain and redeploy.

Smoke test:

- `https://<domain>/` renders the landing page.
- `https://<domain>/api/health` returns `{"status":"ok",...}`.
- `https://<domain>/login` renders, registration sends a confirmation email.
- `https://<domain>/dashboard` redirects to `/login` when signed out.

## 6. Widget hosting (Phase 6)

The widget is a separate static artifact (`apps/widget/dist/widget.js`). Options:

- A second Vercel project with root `apps/widget` and output `dist`.
- Any static CDN (Cloudflare Pages, Netlify, S3).

The embed tag points at that public URL:

```html
<script src="https://<widget-host>/widget.js" data-widget-id="..." async></script>
```

The public chat API must allow the widget host in CORS, and each customer website's origin must
be registered in the dashboard.

## Notes

- Vercel's Hobby plan is limited to non-commercial use under its terms. Before commercial launch,
  upgrade the plan or move the web app to a commercial-friendly host.
- Supabase free-tier projects pause after a period of inactivity; they resume from the dashboard.
- Never commit `.env.local`, Vercel tokens or Supabase keys.
