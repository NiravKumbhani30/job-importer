# Architecture & Design Decisions

## System Overview

The Job Importer is a full-stack system that fetches job listings from multiple RSS/XML APIs, queues them for background processing, and tracks each import run with detailed statistics.

```
┌─────────────────────────────────────────────────────────┐
│                    Admin UI (Next.js)                    │
│  - Import History Table       - Trigger Imports          │
│  - Real-time SSE Updates      - Failure Drawer           │
└───────────────────┬─────────────────────────────────────┘
                    │ HTTP / SSE
┌───────────────────▼─────────────────────────────────────┐
│              Express.js Backend (:5000)                  │
│                                                          │
│  POST /api/imports/trigger  →  Creates ImportLog         │
│  GET  /api/imports          →  Paginated history         │
│  GET  /api/sse              →  Live progress stream      │
│  GET  /api/jobs             →  Paginated job list        │
└──────┬────────────────────────────────────────┬──────────┘
       │ Enqueue                                │ Subscribe
┌──────▼──────────┐                   ┌────────▼──────────┐
│  BullMQ Queue   │                   │  Redis Pub/Sub    │
│  (Redis-backed) │                   │  (SSE broadcast)  │
└──────┬──────────┘                   └────────▲──────────┘
       │ Dequeue                               │ Publish
┌──────▼──────────────────────────────────────┤───────────┐
│                  BullMQ Worker               │           │
│                                             │           │
│  1. Fetch XML from feedUrl                 │           │
│  2. Parse XML → JSON (fast-xml-parser)     │           │
│  3. Validate each job item                 │           │
│  4. Batch upsert → MongoDB (guid index)    │           │
│  5. Update ImportLog stats                 │           │
│  6. Publish progress events ──────────────►│           │
└──────────────────────────────────────────────────────────┘
                    │
         ┌──────────▼──────────┐
         │      MongoDB         │
         │  ┌──────────────┐   │
         │  │   jobs       │   │
         │  │   (upsert)   │   │
         │  └──────────────┘   │
         │  ┌──────────────┐   │
         │  │ import_logs  │   │
         │  └──────────────┘   │
         └─────────────────────┘
```

## Key Architecture Decisions

### 1. BullMQ over Bull (classic)
**Decision**: Use BullMQ (Bull v4+) instead of the original Bull package.
**Reason**: BullMQ is actively maintained, has first-class TypeScript types, and handles retries and stalled jobs without extra wiring.

### 2. Redis Pub/Sub for SSE (not direct EventEmitter)
**Decision**: Worker publishes progress to a Redis channel; Express SSE route subscribes to that channel.
**Why not EventEmitter**: Worker and server could run as separate Node.js processes (e.g., during horizontal scaling). A shared in-process EventEmitter would break in that scenario. Redis pub/sub bridges the process boundary correctly.
**Why SSE over Socket.IO**: SSE is HTTP/1.1 native, requires zero client library, and is sufficient for one-directional push (server → client progress). Socket.IO would add 70KB+ of client JS for no benefit here.

### 3. MongoDB Upsert with `guid` Deduplication
**Decision**: Every job has a `guid` field (sourced from `<guid>` or `<link>`) with a unique index. All writes use `findOneAndUpdate({ upsert: true })`.
**Why**: This pattern scales on large feeds:
- No duplicate writes, even if the same feed is imported multiple times
- O(1) lookup by guid (compound index on guid)
- Atomic operation — no race conditions between concurrent workers
- `findOneAndUpdate` returns `null` for new inserts, old doc for updates → we can track `newJobs` vs `updatedJobs` exactly

### 4. Batched Processing (configurable `BATCH_SIZE`)
**Decision**: Jobs are processed in chunks of `BATCH_SIZE` (default: 50) using `Promise.allSettled`.
**Why**: Processing everything in one `Promise.all` would spike memory and DB load. Chunking:
- Limits concurrent MongoDB operations
- Prevents memory spikes
- Allows progress reporting per batch

### 5. Separate Redis Connections (BullMQ + Pub/Sub + Publisher)
**Decision**: Three separate IORedis instances.
**Why**: Redis pub/sub connections cannot share channels with BullMQ's blocking commands. Sharing would cause protocol errors. Three connections keep responsibilities clean and avoid interference.

### 6. Cron as a "Fire and Forget" Scheduler
**Decision**: `node-cron` only enqueues jobs, never processes them inline.
**Why**: The cron job itself is instant (<1ms). If it processed feeds inline, a slow network request would block the cron timer. Delegating to BullMQ ensures retries, concurrency control, and failure tracking are all handled correctly.

## Scaling Path (Future)

```
Current (Monolith)                Future (Microservices)
─────────────────                 ────────────────────────
Single Node.js process            Separate services:
├── Express server        →         ├── API Gateway
├── BullMQ worker         →         ├── Worker fleet (N pods)
└── Cron scheduler        →         └── Scheduler service

Single MongoDB            →       MongoDB Atlas (sharded)
Single Redis              →       Redis Cluster / Redis Cloud
```

**Horizontal scaling is already designed in**:
- Worker can run as standalone process: `npm run worker`
- SSE layer uses Redis pub/sub (not in-process EventEmitter)
- `WORKER_CONCURRENCY` and `BATCH_SIZE` are env-configurable
- Idempotent job IDs in BullMQ prevent duplicate processing

## MongoDB Collection Design

### `jobs`
| Field | Type | Notes |
|---|---|---|
| `guid` | String (unique, indexed) | Deduplication key |
| `title` | String (required) | |
| `company` | String | |
| `location` | String | |
| `jobType` | String | full-time, part-time, etc. |
| `category` | String | |
| `description` | String | |
| `link` | String (required) | |
| `pubDate` | Date | Indexed compound with category |
| `sourceUrl` | String | Which feed this came from |
| `salary` | String | |
| `tags` | String[] | |
| `region` | String | |

**Indexes**:
- `{ guid: 1 }` — unique, primary dedup key
- `{ category: 1, pubDate: -1 }` — category filter + date sort
- `{ sourceUrl: 1, pubDate: -1 }` — per-feed filtering

### `import_logs`
| Field | Type | Notes |
|---|---|---|
| `fileName` | String | Feed URL |
| `timestamp` | Date | When import started |
| `status` | Enum | pending, running, completed, failed |
| `totalFetched` | Number | Items in feed |
| `totalImported` | Number | newJobs + updatedJobs |
| `newJobs` | Number | Upserted as new |
| `updatedJobs` | Number | Upserted as update |
| `failedJobs` | Number | Skipped/errored |
| `failureReasons` | Array | { jobGuid, jobTitle, reason } |
| `duration` | Number | Milliseconds |

**Indexes**:
- `{ fileName: 1 }` — filter by source
- `{ timestamp: -1, status: 1 }` — pagination + status filter

## Feed XML Parsing Strategy

The system handles two XML formats:
1. **Jobicy** — WordPress site with WP Job Manager plugin. Uses custom namespace fields like `job_types`, `job_listing_region`, `job_listing_company`, `job_listing_salary`
2. **HigherEdJobs** — Standard RSS 2.0

`xmlParser.ts` tries feed-specific fields first, then common RSS fields, then empty strings so small schema differences do not break imports.
