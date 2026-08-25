# ZitiHub — Custom ROM Hub for OnePlus Nord CE 3 5G (ziti)

A production-ready, full-stack web application for discovering and publishing
custom ROMs for the **OnePlus Nord CE 3 5G** (codename `ziti`).

ZitiHub is an **information directory**: maintainers publish listings,
releases, screenshots, checksums and flashing guides; users browse, search and
follow them. The platform never hosts ROM binaries — downloads link to
external hosts and clicks are tracked for statistics.

The database is seeded with **real community listings** (AxionAOSP, EvolutionX,
LineageOS 23.0, YAAP, Project Infinity X, LunarisAOSP) — see
[Data provenance](#data-provenance).

---

## Features

### Public site

- Polished dark-first landing page (light mode supported) with live stats:
  ROM count, maintainers, releases, tracked downloads
- Featured / Recently updated / Recently added / Popular sections + latest releases feed
- Single-device site dedicated to ziti — prominent data-loss warnings on the
  home page and every ROM page
- Searchable & filterable ROM directory (`/roms?android=16&status=stable&sort=updated`)
  with pagination and URL-preserved filters
- Rich ROM pages: overview specs (only non-empty fields render), features,
  working/not-working grid, known issues with severity, releases with latest
  highlighted, responsive screenshot gallery with keyboard-navigable lightbox,
  external downloads with SHA-256/MD5 display and click tracking, structured
  flashing guide with numbered steps, copyable command blocks, warning/note
  callouts, changelog, maintainer card and moderated comments
- Maintainer profiles with badge system (Community / Verified / Official Project / Unofficial Build)
- Report system (broken download, incorrect info, fake maintainer, malicious
  file, outdated ROM, incorrect guide, spam, other)
- Full SEO: per-ROM titles/descriptions, canonical URLs, OpenGraph with cover
  image, `sitemap.xml`, `robots.txt`
- Custom 404 / 500 / forbidden states and helpful empty states everywhere

### Maintainer dashboard

- Email/password auth (bcrypt, JWT sessions via Auth.js v5)
- Dashboard stats: total/published/draft ROMs, pending submissions, downloads
- Guided ROM creation → tabbed editor:
  - **Details** — basic info, description & features (Markdown), Android/build
    info, device requirements, technical status, working/not-working toggles, links, SEO
  - **Releases & Downloads** — versioned releases (type, build date, security
    patch, firmware/recovery requirements) + external download links with checksums
  - **Screenshots** — upload (validated), reorder, set cover, delete
  - **Installation Guide** — general warning, prerequisites, ordered steps
    across 11 sections with commands, warnings, notes; reorderable up/down
  - **Known Issues** — severity/status CRUD
  - **Changelog** — versioned entries
- Draft autosave-on-submit workflow: DRAFT → SUBMITTED → APPROVED → PUBLISHED (+ REJECTED with reason)
- Duplicate, delete, publish/unpublish actions
- Profile editor + password change

### Admin panel

- Overview stats with alert badges for pending work
- ROM review queue: approve / reject (with reason shown to maintainer) /
  publish / unpublish / feature / verify
- User management: assign maintainer badges, suspend/unsuspend with reason
- Report moderation: resolve or dismiss with internal notes

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 (dark-first design tokens) |
| UI | Hand-rolled shadcn-style components + Lucide icons |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Auth | Auth.js v5 (NextAuth) credentials provider, bcrypt hashing |
| Validation | Zod (all inputs, server-side re-validated) |
| Markdown | marked + sanitize-html (XSS-hardened allowlist) |
| Storage | Pluggable driver: local disk (dev) / S3-compatible (stub) |
| Tests | Vitest (unit + DB integration) |

## Requirements

- Node.js ≥ 20
- PostgreSQL ≥ 14
- npm

## Installation

```bash
git clone <your-repo-url> zitihub && cd zitihub
npm install
cp .env.example .env          # then edit values
```

Generate an auth secret:

```bash
openssl rand -base64 32
```

## Environment variables

See [.env.example](./.env.example). Key variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Session signing secret (required in production) |
| `AUTH_URL` | Canonical origin for cookies/redirects |
| `NEXT_PUBLIC_APP_URL` | Public URL used for SEO/sitemap/canonicals |
| `STORAGE_DRIVER` | `local` (default) or `s3` |
| `LOCAL_STORAGE_PATH` | Where local uploads are written |

## Database setup

```bash
# create the database once (adjust to your environment)
createdb zitihub

# apply migrations
npm run db:migrate        # dev — creates/applies migrations
# or, for CI/production pipelines:
npm run db:deploy         # applies existing migrations only

# generate client after schema changes
npm run db:generate

# seed demo content (device, admin, 5 demo ROMs, guides, screenshots…)
npm run db:seed

# optional GUI
npm run db:studio
```

Migrations live in [`prisma/migrations`](./prisma/migrations).

## Development

```bash
npm run dev                # http://localhost:3000
```

Seeded accounts (development only):

The seed creates the **site admin** from environment variables — set
`ADMIN_EMAIL`, `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env`
(see `.env.example`) before running `npm run db:seed`. No ROM listings are
seeded; content is created through the maintainer/admin UI.

## Data provenance

The database is seeded with **real community listings** for the ziti device —
AxionAOSP, EvolutionX, LineageOS 23.0, YAAP, Project Infinity X and
LunarisAOSP — including releases, download links, changelogs, known issues,
screenshots and the ziti flashing guide.

Only information published by the community is stored; unknown fields
(checksums, file sizes, security patch levels) are left empty rather than
invented. Download links point to the maintainers' own external hosts exactly
as published.

## Production build

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

## Deployment notes

- Deploy behind HTTPS; Auth.js marks cookies secure automatically on https origins.
- Set all env vars from `.env.example`; never commit `.env`.
- Run `npm run db:deploy` as a release step.
- The rate limiter is in-memory (single instance). For horizontal scaling,
  swap `lib/rate-limit.ts` for a Redis-backed implementation.
- Password-reset tokens are generated and stored but email delivery is not
  wired — connect your SMTP/provider where indicated in
  `server/actions/auth.ts`.

## Storage configuration

The storage abstraction lives in [`lib/storage.ts`](./lib/storage.ts):

```ts
interface StorageDriver {
  save(data: Buffer, fileName: string, folder: string): Promise<StoredFile>;
  delete(key: string): Promise<void>;
}
```

- **local** — writes under `LOCAL_STORAGE_PATH` (served from `/uploads`)
- **s3** — any S3-compatible bucket: AWS S3, Cloudflare R2 (10 GB free),
  Backblaze B2, Minio. Configure `S3_BUCKET`, `S3_ACCESS_KEY_ID`,
  `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` (and `S3_ENDPOINT`/`S3_REGION` for
  R2 — see `.env.example`). The AWS SDK is loaded lazily, so the local
  driver never pays for it.

All image uploads are validated by extension, declared MIME type, size limit
(5 MB) **and magic bytes**, so executables disguised as images are rejected.

## Admin setup

1. Register a normal account at `/register`.
2. Promote it from your database:

   ```sql
   UPDATE "User" SET role = 'ADMIN' WHERE email = 'you@example.com';
   ```

3. Log out and back in so the JWT picks up the new role.

## Testing

```bash
npm test
```

- **Unit tests** — slugify/formatting utils, markdown sanitizer XSS cases,
  rate limiter, upload magic-byte validation, Zod schemas, hashing
- **DB integration tests** — publishing workflow transitions, single-latest
  release invariant, cascade deletes, guide step ordering constraints,
  unique email/username enforcement, report lifecycle

These tests require a reachable `DATABASE_URL`. They create uniquely-suffixed
records and clean up after themselves.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `P1001 can't reach database` | Check `DATABASE_URL`; ensure Postgres runs |
| Login loops back to `/login` | Wrong credentials, or the account is suspended |
| 403 page after login | Account role is `USER` — only MAINTAINER/ADMIN may access dashboards |
| Upload rejected | Only PNG/JPEG/WebP ≤ 5 MB with matching magic bytes are accepted |
| Sitemap missing ROMs | ROMs must be `PUBLISHED`; check `NEXT_PUBLIC_APP_URL` |
| Port already in use | `PORT=3100 npm start` |

## Security model

- bcrypt password hashing (cost 12); plaintext passwords are never stored or logged
- HTTP-only signed session cookies (JWT strategy, 7-day expiry)
- Authorization checks in every server action and guarded layout
- Zod validation on every mutation; Prisma parameterized queries throughout
- Per-IP/action in-memory rate limiting on register/login/forgot-password/comments/reports
- Strict security headers via middleware (frame-deny, nosniff, referrer policy)
- Markdown rendered through an allowlist sanitizer; user HTML is never trusted
- Guide commands render as inert text — the server never executes database content
- Download links redirect through `/api/download/[id]` which enforces http(s) schemes
- Secrets live exclusively in environment variables

## License

MIT — see individual upstream projects for their respective licenses. This is
an independent community project, not affiliated with OnePlus.
