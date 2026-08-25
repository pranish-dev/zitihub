# Deploying ZitiHub for free

ZitiHub is a standard **Next.js 15 + Prisma + PostgreSQL** app, so the cheapest
reliable setup is a free serverless host plus a free managed Postgres. Total
cost: **$0/month** for a small community site.

Recommended stack:

| Piece | Service | Free tier |
|---|---|---|
| Web app | [Vercel](https://vercel.com) (Hobby) | Unlimited personal projects, 100 GB bandwidth/mo |
| Database | [Neon](https://neon.tech) | 0.5 GB storage, autosuspend after ~5 min idle |
| Code hosting | GitHub | Free |

Alternatives are listed at the bottom.

---

## Before you start — two things to know

1. **Screenshot *uploads* need object storage on serverless.** The default
   `local` driver writes to `./public/uploads`, and Vercel's filesystem is
   read-only — uploads would fail there. **Screenshot-by-URL still works
   perfectly** (it's how all the seeded ROMs work), and comments, releases,
   guides, reports etc. are unaffected. To enable real uploads, flip
   `STORAGE_DRIVER=s3` with a free S3-compatible bucket — see
   [Enabling uploads with Cloudflare R2](#enabling-uploads-with-cloudflare-r2).
2. **The seed creates your admin account from env vars.** Before running
   `db:seed`, set `ADMIN_EMAIL`, `ADMIN_USERNAME` and `ADMIN_PASSWORD`
   (locally in `.env`; never commit them). No ROM listings are seeded — the
   site starts empty and you publish content through the UI.

---

## Step 0 — One-time project fix

`package.json` now includes a `postinstall: prisma generate` script. Without
it, the Prisma client is never generated during a fresh CI install and the
build fails. It's already added — just don't remove it.

---

## Step 1 — Push the code to GitHub

```bash
git init                # if not already a repo
git add -A
git commit -m "ZitiHub initial commit"
git branch -M main
git remote add origin https://github.com/<you>/zitihub.git
git push -u origin main
```

> Make sure `.env` is committed **never** — it's already covered by
> `.gitignore`. All secrets live only in the host's environment variables.

---

## Step 2 — Create the free database (Neon)

1. Sign up at <https://neon.tech> with GitHub.
2. Create a project (name: `zitihub`). Region: pick the one closest to you.
3. Open **Connection Details**, choose **Prisma** from the framework dropdown —
   Neon gives you a pooled connection string that looks like:

```
postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/zitihub?sslmode=require
```

Copy it. You'll need it twice: once locally (to migrate/seed) and once in
Vercel.

<details>
<summary>Supabase alternative</summary>

Create a project at <https://supabase.com>, then use **Project Settings →
Database → Connection string → URI** (port `6543`, transaction pooler) as your
`DATABASE_URL`. Note: Supabase pauses free projects after ~1 week of
inactivity; Neon autosuspends but wakes automatically on request.
</details>

---

## Step 3 — Import the repo into Vercel

1. Go to <https://vercel.com/new> and click **Import** next to your
   `zitihub` repo.
2. Framework preset is detected as **Next.js** — leave build settings default.
3. Before clicking Deploy, open **Environment Variables** and add:

| Name | Value | Notes |
|---|---|---|
| `DATABASE_URL` | your Neon pooled connection string | required |
| `AUTH_SECRET` | long random string | generate: `openssl rand -base64 32` |
| `AUTH_URL` | `https://<your-app>.vercel.app` | enables secure cookies (must be https) |
| `NEXT_PUBLIC_APP_URL` | `https://<your-app>.vercel.app` | used by sitemap/robots/OG URLs |

4. Click **Deploy**. The first build runs `npm install` (which triggers
   `prisma generate`) and `next build`.

It will deploy successfully even though the database is still empty — that's
fine, we populate it next.

---

## Step 4 — Migrate & seed the cloud database

Run these **from your local machine**, pointing at Neon:

```bash
# apply the schema
DATABASE_URL="<your-neon-pooled-url>" npx prisma migrate deploy

# create the device record + your admin account (reads ADMIN_* from .env;
# pass the vars inline if seeding against Neon from a different shell)
DATABASE_URL="<your-neon-pooled-url>" npm run db:seed
```

Refresh your deployed site — it starts empty; log in at `/login` with your
`ADMIN_EMAIL` / `ADMIN_PASSWORD` and publish ROM listings through the
maintainer dashboard (or approve submissions in `/admin`).

---

## Step 5 — Verify the deployment

- [ ] `/` renders featured + latest ROMs
- [ ] `/roms/evolutionx` shows releases, screenshots (external images render),
      downloads redirect to SourceForge/pixeldrain and count clicks
- [ ] Log in works; admin panel loads at `/admin`
- [ ] Registering a new account works (credentials auth, no email needed)
- [ ] `/sitemap.xml` shows your production domain (from `NEXT_PUBLIC_APP_URL`)

---

## Adding a custom domain (e.g. `ziti.pranish.info.np`)

Vercel gives you `your-app.vercel.app` for free, and you can attach your own
domain at no cost — free TLS/HTTPS certificate included, renewed
automatically.

### 1. Add the domain in Vercel

Project → **Settings → Domains** → enter `ziti.pranish.info.np` → **Add**.
Vercel will tell you it needs a CNAME record and offer to create DNS records
automatically if your registrar is supported — otherwise do the next step
manually.

### 2. Create the DNS record

`.np` domains are registered via register.com.np and usually have DNS managed
by your nameserver provider (e.g. Cloudflare, or your host's DNS panel).
Add one record there:

| Type | Name / Host | Value |
|---|---|---|
| `CNAME` | `ziti` | `cname.vercel-dns.com` |

Notes:
- For a **subdomain** (`ziti.pranish.info.np`) always use the CNAME above.
- If you ever want the **apex** (`pranish.info.np`) itself, use an `A` record
  pointing to `76.76.21.21` instead.
- If your DNS is on Cloudflare, set the record to **DNS only** (grey cloud),
  not proxied — Vercel issues its own certificate and proxying breaks it.

Back in Vercel, wait until the domain shows **Valid Configuration** (usually
minutes; `.np` DNS propagation can take up to a few hours).

### 3. Update the environment variables

The app builds absolute URLs from env vars, so point them at the new domain:

| Name | New value |
|---|---|
| `AUTH_URL` | `https://ziti.pranish.info.np` |
| `NEXT_PUBLIC_APP_URL` | `https://ziti.pranish.info.np` |

Settings → Environment Variables → edit both → **Deployments → Redeploy**
(the latest deployment must be redeployed for public env vars to take effect).

### 4. Verify

- [ ] `https://ziti.pranish.info.np` loads with a valid padlock
- [ ] Login works (cookies are now `Secure` because `AUTH_URL` is https)
- [ ] `/sitemap.xml` and share-preview links use the new domain

That's it — `http://your-app.vercel.app` keeps working too and redirects
traffic to whichever domain you mark as **Primary** in Settings → Domains.

---

## Enabling uploads with Cloudflare R2

The S3 driver is fully implemented (`lib/storage.ts`) and works with any
S3-compatible bucket. Cloudflare R2's free tier includes **10 GB storage and
free egress** — plenty for ROM screenshots.

**1. Create the bucket.** In the Cloudflare dashboard open **R2 Object
Storage → Create bucket** (name e.g. `zitihub-uploads`).

**2. Make it publicly readable.** Bucket → **Settings → Public access**:
enable the **r2.dev subdomain** (fine for small sites) or connect a custom
domain like `cdn.yourdomain.com`. Note the public base URL, e.g.
`https://pub-xxxxxxxx.r2.dev`.

**3. Create an API token.** R2 → **Manage API tokens → Create API token**,
permission **Object Read & Write**, scoped to your bucket. This gives you an
Access Key ID and Secret.

**4. Set the env vars in Vercel** (and `.env` locally if you want to test):

| Name | Example value |
|---|---|
| `STORAGE_DRIVER` | `s3` |
| `S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_BUCKET` | `zitihub-uploads` |
| `S3_ACCESS_KEY_ID` | from the API token |
| `S3_SECRET_ACCESS_KEY` | from the API token |
| `S3_PUBLIC_URL` | `https://pub-xxxxxxxx.r2.dev` |

Redeploy after saving. Uploads in the maintainer editor now go straight to
the bucket, and deleting a screenshot removes the object too.

> Keep the bucket's write credentials server-side only — they never reach the
> browser; uploads flow through a validated server action (extension + MIME +
> size + magic-byte checks).

---

## Notes on password reset

Password-reset tokens are generated and stored, but no email is sent — there's
no mail provider wired up. On a public instance either handle resets manually
(admin updates passwords via DB), or wire an email provider (Resend has a free
tier) into `server/actions/auth.ts`.

---

## Maintenance workflow

Code changes are live on every `git push` to `main` — Vercel rebuilds
automatically. Schema changes:

```bash
npx prisma migrate dev --name my_change          # local: create migration
git add prisma/migrations && git commit && git push   # Vercel rebuilds app…
DATABASE_URL="<neon>" npx prisma migrate deploy       # …you apply schema
```

Re-seeding is safe to repeat — the seed upserts by slug/email.

---

## Other free hosting options

| Host | Verdict |
|---|---|
| **Netlify** | Works like Vercel (same env vars). Next.js support is good but slightly less seamless. |
| **Render** | Free web service spins down after 15 min idle → slow first load (~30 s). Its free Postgres expires after 30 days — pair Render with Neon instead. |
| **Cloudflare Pages** | Requires the `@cloudflare/next-on-pages` adapter and edge-compatible Prisma driver (`@prisma/adapter-wasm` + Neon serverless). Doable, but more work than this guide covers. |
| **Fly.io / Railway** | No longer meaningfully free (~$2–5/mo minimum). Skip unless you want always-on VMs. |

**Bottom line:** Vercel Hobby + Neon free is the zero-friction path — both are
built for exactly this stack.
