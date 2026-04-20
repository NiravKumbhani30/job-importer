# Job Importer

Backend pulls job listings from the RSS/XML feeds below, enqueues work on Redis (BullMQ), upserts into MongoDB, and records each run in `import_logs`. The Next.js admin UI shows import history (pagination, filters), per-run failure detail, and live progress over SSE.

Design notes and tradeoffs: [docs/architecture.md](docs/architecture.md).

---

## Repository layout

```
├── client/          Next.js admin UI
├── server/          Express API, worker, cron
├── docs/
│   └── architecture.md
├── docker-compose.yml
└── README.md
```

---

## What is implemented

| Area           | Behavior                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feeds          | 9 XML sources (eight Jobicy + one HigherEdJobs); parsed to normalized job objects before DB write.                                                            |
| Scheduling     | `node-cron` enqueues all feeds on `CRON_SCHEDULE` (default: hourly). Manual run from the UI or `POST /api/imports/trigger`.                                   |
| Queue          | BullMQ on Redis; configurable concurrency; retries with exponential backoff on fetch failures.                                                                |
| MongoDB        | Jobs collection (upsert by `guid`); `import_logs` collection for one document per import run.                                                                 |
| Import history | `fileName` = feed URL; `totalImported` = inserted count (new + updated); `newJobs` / `updatedJobs` / `failedJobs`; `failureReasons` for validation/DB errors. |
| Admin UI       | History table, stats, date/status filters, pagination, drawer for failures, SSE for in-progress updates.                                                      |
| Ops            | Docker Compose for local full stack; optional Render + Vercel + Atlas + Redis Cloud (see below).                                                              |

**Configured feed URLs** (same set as in `server/src/helpers/feedUrls.ts`):

1. `https://jobicy.com/?feed=job_feed`
2. `https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time`
3. `https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france`
4. `https://jobicy.com/?feed=job_feed&job_categories=design-multimedia`
5. `https://jobicy.com/?feed=job_feed&job_categories=data-science`
6. `https://jobicy.com/?feed=job_feed&job_categories=copywriting`
7. `https://jobicy.com/?feed=job_feed&job_categories=business`
8. `https://jobicy.com/?feed=job_feed&job_categories=management`
9. `https://www.higheredjobs.com/rss/articleFeed.cfm`

---

## Prerequisites

| Tool    | Notes                                           |
| ------- | ----------------------------------------------- |
| Node.js | 20+                                             |
| npm     | Used for installs (`corepack enable` if needed) |
| MongoDB | Local or Atlas                                  |
| Redis   | Local or Redis Cloud                            |

---

## Quick start (Docker)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/NiravKumbhani30/job-importer.git
cd job-importer
docker-compose up --build
```

s

- App: http://localhost:3000
- API: http://localhost:5000
- Health: http://localhost:5000/health

---

## Quick start (local)

### Server

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Example `.env`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/job_importer
REDIS_URL=redis://localhost:6379
WORKER_CONCURRENCY=5
BATCH_SIZE=50
FRONTEND_URL=http://localhost:3000
CRON_SCHEDULE=0 * * * *
```

### Client

```bash
cd client
cp .env.local.example .env.local
npm install
npm run dev
```

`.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Production build:

```bash
cd server && npm run build && npm start
cd client && npm run build && npm start
```

Standalone worker (same queue, separate process): from `server`, run `npm run worker`.

---

## Tests

```bash
cd server
npm install
npm test
```

Vitest, no live MongoDB/Redis. Covers configured feed URLs and XML parsing helpers.

---

## HTTP API (summary)

| Method | Path                         | Purpose                                                                         |
| ------ | ---------------------------- | ------------------------------------------------------------------------------- |
| GET    | `/health`                    | Liveness                                                                        |
| GET    | `/api/imports/feeds`         | List feed sources                                                               |
| POST   | `/api/imports/trigger`       | Enqueue import(s); body `{ "feedUrl": "<optional exact url>" }` or omit for all |
| GET    | `/api/imports`               | Paginated history (`page`, `limit`, `status`, `from`, `to`)                     |
| GET    | `/api/imports/:id`           | One log including `failureReasons`                                              |
| GET    | `/api/imports/stats/summary` | Dashboard aggregates                                                            |
| GET    | `/api/jobs`                  | Paginated jobs                                                                  |
| GET    | `/api/sse`                   | SSE progress stream                                                             |

---

## Environment variables

**Server** (`server/.env`)

| Variable             | Default                                  | Purpose                                     |
| -------------------- | ---------------------------------------- | ------------------------------------------- |
| `NODE_ENV`           | `development`                            | Runtime mode                                |
| `PORT`               | `5000`                                   | HTTP port                                   |
| `MONGODB_URI`        | `mongodb://localhost:27017/job_importer` | MongoDB URI                                 |
| `REDIS_URL`          | `redis://localhost:6379`                 | Redis for BullMQ + SSE pub/sub              |
| `WORKER_CONCURRENCY` | `5`                                      | BullMQ worker concurrency                   |
| `BATCH_SIZE`         | `50`                                     | Jobs upserted per batch inside a worker job |
| `FRONTEND_URL`       | `http://localhost:3000`                  | CORS origin                                 |
| `CRON_SCHEDULE`      | `0 * * * *`                              | Cron expression for scheduled enqueue       |

**Client** (`client/.env.local`)

| Variable              | Purpose                        |
| --------------------- | ------------------------------ |
| `NEXT_PUBLIC_API_URL` | API origin (no trailing slash) |

---

## Deployment (Atlas + Redis Cloud + Render + Vercel)

1. **MongoDB Atlas** — Create a cluster; set `MONGODB_URI` on the server service.
2. **Redis** — Redis Cloud or similar; set `REDIS_URL`.
3. **API (e.g. Render)** — Root directory `server`; build `npm install && npm run build`; start `npm start`; copy env vars.
4. **UI (e.g. Vercel)** — Root directory `client`; set `NEXT_PUBLIC_API_URL` to the public API URL.

---

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind
- Backend: Node.js, Express, TypeScript
- Data: MongoDB, Mongoose (`jobs`, `import_logs`)
- Queue: BullMQ, Redis (IORedis); SSE via Redis pub/sub
- XML: `fast-xml-parser`
- Env validation: Zod
- Cron: `node-cron`

---

## Assumptions

1. **Dedup key** — Prefer RSS `<guid>`, else `<link>`, else `sourceUrl` + title.
2. **Feed shape** — RSS 2.0; Jobicy fields mapped explicitly in the parser.
3. **Failures** — At most 500 `failureReasons` entries stored per run to cap document size.
4. **Scale** — Batched upserts and indexed `guid` are meant to stay sane on very large feeds; default worker runs in the API process unless you start `npm run worker` separately.
