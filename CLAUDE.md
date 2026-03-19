# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

EOD Report System — an internal tool where team members log raw activity entries throughout the day, then a BullMQ pipeline automatically ingests them, summarizes via Claude API (`claude-sonnet-4-6`), validates with Zod, formats as Markdown reports, and pushes real-time status via Socket.io.

**This repo is currently in planning phase.** Only `plan.md` exists; implementation follows the milestones defined there.

## Commands

```bash
# Infrastructure (required before anything else)
docker compose up -d        # Start Redis + MongoDB
docker compose down         # Stop containers

# From repo root (pnpm monorepo)
pnpm install                # Install all workspace dependencies
pnpm dev                    # Start all apps in dev mode
pnpm build                  # Build all apps
pnpm lint                   # Run ESLint
pnpm test                   # Run all tests

# Type checking
pnpm tsc --noEmit           # Must pass with zero errors before any PR
```

Apps run at: API → `http://localhost:3001`, Web → `http://localhost:5173`, Bull Board → `/admin/queues`

## Architecture

### Monorepo Structure

```
apps/api/     — Express + TypeScript backend (port 3001)
apps/web/     — React + TypeScript frontend (port 5173)
packages/shared/ — Shared Zod schemas and TypeScript types
```

### Core Pipeline (4-stage BullMQ job chain)

```
POST /api/eod/generate
    → dispatchIngest()
    → [INGEST worker]    — fetch activities from MongoDB, dispatch SUMMARIZE
    → [SUMMARIZE worker] — call Claude API, dispatch VALIDATE
    → [VALIDATE worker]  — Zod parse, throw on failure (triggers BullMQ retry), dispatch FORMAT
    → [FORMAT worker]    — JSON → Markdown, save Report to MongoDB, emit Socket.io
```

Each worker only processes its own job type (`if (job.name !== 'INGEST') return`), all listening on the same `eod-queue`. This enables independent scaling.

### Key Architectural Decisions

**Redis connection** — must use `maxRetriesPerRequest: null` (IORedis setting required by BullMQ's blocking commands):
```typescript
// config/redis.ts
new Redis({ host, port, maxRetriesPerRequest: null })
```

**Job chaining** — workers dispatch the next job themselves after success; jobs carry cumulative payload (`activityIds` added by INGEST, `rawLLMOutput` by SUMMARIZE, `structuredData` by VALIDATE).

**LLM validation loop** — VALIDATE worker throws Zod errors as the exception message; BullMQ retries (3x, exponential backoff: 2s→4s→8s); SUMMARIZE worker's `retryContext` parameter includes prior Zod errors in the Claude prompt on retry.

**Dependency direction** — workers must not import from controllers. Flow is strictly: `controller → service → repository` and `worker → repository + queue dispatcher + socket emitter`.

**Socket.io rooms** — each user joins `user:{userId}`; `emitJobUpdate(userId, update)` targets only that user's room.

### Layer Responsibilities

| Layer | Location | Purpose |
|---|---|---|
| Routes | `routes/` | HTTP routing only, delegates to controllers |
| Controllers | `controllers/` | Request parsing, response shaping |
| Services | `services/` | Business logic |
| Repositories | `repositories/` | All MongoDB queries |
| Workers | `workers/` | BullMQ job processors, one per job type |
| Queues | `queues/` | Queue definition + dispatcher functions |
| Validators | `validators/` | Zod schemas (including LLM output contract) |

### API Response Shape

All endpoints return `{ success: boolean, message: string, data: T }`.

## Environment Variables

Copy `.env.example` to `.env`:

```
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://localhost:27017/eod-reports
REDIS_HOST=localhost
REDIS_PORT=6379
ANTHROPIC_API_KEY=sk-ant-...
API_SECRET_KEY=your-secret-key
```

## Code Standards

- No `any` types unless justified with a comment
- No `console.log` — use `logger.ts`
- All LLM output validated by Zod before MongoDB insert
- Every job state change emits via Socket.io
- TypeScript must compile with zero errors (`pnpm tsc --noEmit`)

## Git Workflow

- Branch from `staging`: `feature/*`, `fix/*`, `chore/*`
- PRs target `staging`; only `staging → main` after integration testing
- Conventional Commits: `feat:`, `fix:`, `chore:`, `test:`, `refactor:`, `docs:`
- Every PR requires one reviewer approval; no direct commits to `main` or `staging`

## Scope Boundaries

Do not add: user auth system (use API key), multi-team admin, PDF export, Slack integration, analytics charts. See `plan.md` for the full rationale.
