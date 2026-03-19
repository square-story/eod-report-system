# EOD Report System — Build Plan
> Mini tool to manage and automate End-of-Day reports.
> Stack: Node.js + Express + TypeScript + MongoDB + BullMQ + Redis + React
> Architecture pattern aligned with Creeto AI (Sadik MERN + TS Standard)

---

## What We Are Building

A developer-first internal tool where team members dump raw activity logs throughout the day — commits, tasks, blockers, decisions — and at EOD, a BullMQ pipeline automatically:

1. Ingests and deduplicates activity entries
2. Sends them through LLM summarization (Claude API)
3. Validates output with Zod
4. Formats structured Markdown reports
5. Pushes real-time status to the UI via Socket.io
6. Stores the final report in MongoDB

The goal is to deeply understand how BullMQ, Redis, multiple worker services, and team GitHub workflows connect in a real production-grade system — not just make the tool work.

---

## Core Pipeline (How It Works)

```
[Team Member adds activities throughout the day]
            ↓
    [Express API — POST /activities]
            ↓
    [MongoDB — activities collection]
            ↓
    [Trigger: Manual "Generate EOD" button OR 6PM cron]
            ↓
    [BullMQ — eod-queue — INGEST job dispatched]
            ↓
    [INGEST Worker — fetches today's activities by user/team]
            ↓
    [BullMQ — eod-queue — SUMMARIZE job dispatched]
            ↓
    [SUMMARIZE Worker — Claude API call → raw JSON]
            ↓
    [BullMQ — eod-queue — VALIDATE job dispatched]
            ↓
    [VALIDATE Worker — Zod schema check → pass or retry]
            ↓
    [BullMQ — eod-queue — FORMAT job dispatched]
            ↓
    [FORMAT Worker — JSON → Markdown report]
            ↓
    [MongoDB — reports collection — stored]
            ↓
    [Socket.io — real-time push to UI]
            ↓
    [React UI — report rendered, editable, downloadable]
```

Every step is a **separate BullMQ job**. Each job has its own worker. Jobs chain via `job.moveToCompleted()` dispatching the next job. State is tracked on a `jobs` collection in MongoDB.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Runtime | Node.js + TypeScript | Type safety end-to-end |
| Framework | Express.js | Lightweight, familiar |
| Database | MongoDB + Mongoose | Flexible schema for activity logs + reports |
| Job Queue | BullMQ | Production-grade queue with retry, priority, delay |
| Queue Backend | Redis (via Upstash or local Docker) | BullMQ requires Redis |
| LLM | Claude API (`claude-sonnet-4-6`) | Summarization + structuring |
| Validation | Zod | All LLM output validated before DB insert |
| Real-time | Socket.io | Job state pushed to frontend without polling |
| Frontend | React + TypeScript + Tailwind + shadcn/ui | Component library already in stack |
| State | Zustand | Light global state for job tracking |
| Data Fetching | React Query | Activity list, report list |
| Package Manager | pnpm | Per Sadik MERN standard |
| Scheduling | node-cron | 6PM auto-trigger |

---

## Project Structure

```
eod-report-system/
├── apps/
│   ├── api/                        # Express backend
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── db.ts           # MongoDB connection
│   │   │   │   ├── redis.ts        # Redis connection (BullMQ IORedis)
│   │   │   │   └── env.ts          # Validated env vars (Zod)
│   │   │   ├── controllers/
│   │   │   │   ├── activity.controller.ts
│   │   │   │   ├── report.controller.ts
│   │   │   │   └── job.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── activity.service.ts
│   │   │   │   ├── report.service.ts
│   │   │   │   ├── job.service.ts
│   │   │   │   └── llm.service.ts  # Claude API wrapper
│   │   │   ├── repositories/
│   │   │   │   ├── activity.repository.ts
│   │   │   │   ├── report.repository.ts
│   │   │   │   └── job.repository.ts
│   │   │   ├── models/
│   │   │   │   ├── Activity.model.ts
│   │   │   │   ├── Report.model.ts
│   │   │   │   └── Job.model.ts
│   │   │   ├── queues/
│   │   │   │   ├── eod.queue.ts    # Queue definition + dispatcher functions
│   │   │   │   └── index.ts        # Export all queues
│   │   │   ├── workers/
│   │   │   │   ├── ingest.worker.ts
│   │   │   │   ├── summarize.worker.ts
│   │   │   │   ├── validate.worker.ts
│   │   │   │   └── format.worker.ts
│   │   │   ├── validators/
│   │   │   │   ├── activity.validator.ts
│   │   │   │   ├── eod-report.schema.ts   # Zod schema for LLM output
│   │   │   │   └── env.validator.ts
│   │   │   ├── routes/
│   │   │   │   ├── activity.routes.ts
│   │   │   │   ├── report.routes.ts
│   │   │   │   └── job.routes.ts
│   │   │   ├── middlewares/
│   │   │   │   ├── error.middleware.ts
│   │   │   │   └── auth.middleware.ts     # Simple JWT or API key
│   │   │   ├── types/
│   │   │   │   ├── activity.types.ts
│   │   │   │   ├── report.types.ts
│   │   │   │   └── job.types.ts
│   │   │   ├── utils/
│   │   │   │   ├── formatter.ts           # JSON → Markdown
│   │   │   │   ├── cron.ts                # node-cron 6PM trigger
│   │   │   │   └── logger.ts
│   │   │   ├── socket/
│   │   │   │   └── socket.server.ts       # Socket.io setup + emit helpers
│   │   │   └── server.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── web/                        # React frontend
│       ├── src/
│       │   ├── components/
│       │   │   ├── ActivityInput.tsx
│       │   │   ├── ActivityList.tsx
│       │   │   ├── JobStatusBar.tsx       # Real-time job state display
│       │   │   ├── ReportViewer.tsx       # Editable Markdown output
│       │   │   └── GenerateButton.tsx
│       │   ├── hooks/
│       │   │   ├── useActivities.ts       # React Query
│       │   │   ├── useReport.ts           # React Query
│       │   │   └── useJobSocket.ts        # Socket.io subscription hook
│       │   ├── store/
│       │   │   └── jobStore.ts            # Zustand — current job state
│       │   ├── pages/
│       │   │   ├── Dashboard.tsx
│       │   │   └── ReportHistory.tsx
│       │   └── main.tsx
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   └── shared/                     # Shared types between api and web
│       └── src/
│           ├── types.ts
│           └── zod-schemas.ts      # Shared Zod schemas
│
├── pnpm-workspace.yaml
├── .env.example
└── docker-compose.yml              # Redis + MongoDB local dev
```

---

## Database Schemas

### Activity
```typescript
// models/Activity.model.ts
interface IActivity {
  _id: ObjectId;
  userId: string;          // who logged it
  teamId: string;
  source: 'manual' | 'github' | 'slack';
  content: string;         // raw text of what was done
  tags: string[];          // optional: ['feature', 'bugfix', 'meeting']
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  date: string;            // YYYY-MM-DD — for daily bucketing
}
```

### Report
```typescript
// models/Report.model.ts
interface IReport {
  _id: ObjectId;
  jobId: string;           // links back to the BullMQ job
  userId: string;
  teamId: string;
  date: string;            // YYYY-MM-DD
  structured: {            // Zod-validated LLM output
    overview: string;
    completedTasks: string[];
    decisions: string[];
    blockers: string[];
    nextSteps: string[];
  };
  markdown: string;        // final formatted output
  status: 'DRAFT' | 'FINAL';
  createdAt: Date;
  updatedAt: Date;
}
```

### Job (Pipeline Tracking)
```typescript
// models/Job.model.ts
interface IJob {
  _id: ObjectId;
  bullJobId: string;       // BullMQ internal job ID
  type: 'INGEST' | 'SUMMARIZE' | 'VALIDATE' | 'FORMAT';
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'RETRYING';
  userId: string;
  teamId: string;
  date: string;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  retryCount: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

---

## BullMQ Deep Dive — How the Queue Is Wired

This is the core learning area of the project.

### Redis Connection (shared across all workers)

```typescript
// config/redis.ts
import { Redis } from 'ioredis';

export const redisConnection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null, // required for BullMQ
});
```

The `maxRetriesPerRequest: null` setting is mandatory for BullMQ. Without it, BullMQ's blocking Redis commands will throw errors. This is the most common mistake beginners make.

### Queue Definition

```typescript
// queues/eod.queue.ts
import { Queue } from 'bullmq';
import { redisConnection } from '@/config/redis';

export type EodJobType = 'INGEST' | 'SUMMARIZE' | 'VALIDATE' | 'FORMAT';

export interface EodJobPayload {
  userId: string;
  teamId: string;
  date: string;
  activityIds?: string[];      // available after INGEST
  rawLLMOutput?: string;       // available after SUMMARIZE
  structuredData?: object;     // available after VALIDATE
}

export const eodQueue = new Queue<EodJobPayload>('eod-queue', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,             // 2s → 4s → 8s
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

// Dispatcher functions — called by controllers or previous workers
export const dispatchIngest = (payload: EodJobPayload) =>
  eodQueue.add('INGEST', payload, { priority: 1 });

export const dispatchSummarize = (payload: EodJobPayload) =>
  eodQueue.add('SUMMARIZE', payload, { priority: 1 });

export const dispatchValidate = (payload: EodJobPayload) =>
  eodQueue.add('VALIDATE', payload, { priority: 1 });

export const dispatchFormat = (payload: EodJobPayload) =>
  eodQueue.add('FORMAT', payload, { priority: 1 });
```

### Worker Pattern (all 4 workers follow this shape)

```typescript
// workers/ingest.worker.ts
import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import { EodJobPayload, dispatchSummarize } from '@/queues/eod.queue';
import { activityRepository } from '@/repositories/activity.repository';
import { jobRepository } from '@/repositories/job.repository';
import { emitJobUpdate } from '@/socket/socket.server';

export const ingestWorker = new Worker<EodJobPayload>(
  'eod-queue',
  async (job: Job<EodJobPayload>) => {
    // Only handle INGEST jobs — other job types are handled by their own workers
    if (job.name !== 'INGEST') return;

    const { userId, teamId, date } = job.data;

    // 1. Update job record to RUNNING
    await jobRepository.updateStatus(job.id!, 'RUNNING');
    emitJobUpdate(userId, { jobId: job.id, type: 'INGEST', status: 'RUNNING' });

    // 2. Fetch today's activities from MongoDB
    const activities = await activityRepository.findByDateAndUser(date, userId, teamId);

    if (activities.length === 0) {
      throw new Error('No activities found for this date');
    }

    // 3. Update job record to SUCCEEDED
    await jobRepository.updateStatus(job.id!, 'SUCCEEDED');
    emitJobUpdate(userId, { jobId: job.id, type: 'INGEST', status: 'SUCCEEDED' });

    // 4. Chain — dispatch SUMMARIZE with activity IDs
    await dispatchSummarize({
      ...job.data,
      activityIds: activities.map((a) => a._id.toString()),
    });
  },
  {
    connection: redisConnection,
    concurrency: 5,            // how many jobs this worker processes simultaneously
  }
);

// Listen to worker-level events (separate from job events)
ingestWorker.on('failed', async (job, err) => {
  if (!job) return;
  await jobRepository.updateStatus(job.id!, 'FAILED', err.message);
  emitJobUpdate(job.data.userId, {
    jobId: job.id,
    type: 'INGEST',
    status: 'FAILED',
    error: err.message,
  });
});
```

The key design insight: **each worker only handles its own job type** (`if (job.name !== 'INGEST') return`). All 4 workers listen to the same queue, but each worker filters to its own job type. This means you can scale each worker independently.

### Why BullMQ Over a Simple Async Chain

| Problem | Without BullMQ | With BullMQ |
|---|---|---|
| LLM call fails mid-pipeline | Entire request crashes | Job retried with exponential backoff |
| Server restarts mid-job | Job lost forever | Job persists in Redis, resumes on restart |
| 100 users trigger EOD at once | Server overwhelmed | Queue absorbs load, workers process at concurrency limit |
| You need to see what failed | No visibility | Bull Board UI shows all jobs and their states |
| Scheduling 6PM auto-trigger | Complex cron + state management | BullMQ delayed jobs or node-cron triggers queue dispatch |

---

## Zod Validation — LLM Output Contract

The LLM response is never trusted raw. It is always validated before storing.

```typescript
// validators/eod-report.schema.ts
import { z } from 'zod';

export const EODReportSchema = z.object({
  overview: z.string().min(10, 'Overview too short'),
  completedTasks: z.array(z.string()).min(1, 'At least one completed task required'),
  decisions: z.array(z.string()),
  blockers: z.array(z.string()),
  nextSteps: z.array(z.string()),
});

export type EODReport = z.infer<typeof EODReportSchema>;
```

In the VALIDATE worker:

```typescript
// workers/validate.worker.ts
import { EODReportSchema } from '@/validators/eod-report.schema';

// Inside the worker processor:
const parsed = EODReportSchema.safeParse(rawStructuredData);

if (!parsed.success) {
  // Zod gives us exactly what fields failed
  // Retry with a corrective prompt that includes the Zod errors
  const errors = parsed.error.flatten().fieldErrors;
  throw new Error(`Validation failed: ${JSON.stringify(errors)}`);
  // BullMQ will retry this job up to 3 times (configured in queue defaultJobOptions)
  // On each retry, we re-call Claude with the error context in the prompt
}
```

---

## LLM Service — Claude Integration

```typescript
// services/llm.service.ts
import { EODReport } from '@/validators/eod-report.schema';

interface SummarizeInput {
  activities: string[];   // raw activity content strings
  retryContext?: string;  // Zod error context on retry
}

export class LLMService {
  private readonly model = 'claude-sonnet-4-6';
  private readonly apiUrl = 'https://api.anthropic.com/v1/messages';

  async summarizeActivities(input: SummarizeInput): Promise<EODReport> {
    const correctionNote = input.retryContext
      ? `\nPrevious response failed validation with these errors: ${input.retryContext}. Fix them.`
      : '';

    const prompt = `
You are an EOD report generator. Convert these raw activity logs into structured JSON.

Activities:
${input.activities.map((a, i) => `${i + 1}. ${a}`).join('\n')}

Return ONLY valid JSON (no markdown, no explanation) matching this exact shape:
{
  "overview": "1-2 sentence summary of the day",
  "completedTasks": ["task 1", "task 2"],
  "decisions": ["decision 1"],
  "blockers": ["blocker 1"],
  "nextSteps": ["next step 1"]
}
${correctionNote}
    `.trim();

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    const rawText = data.content?.[0]?.text ?? '';

    // Strip any accidental markdown fences before parsing
    const clean = rawText.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  }
}

export const llmService = new LLMService();
```

---

## Real-time Job State — Socket.io

```typescript
// socket/socket.server.ts
import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';

let io: Server;

export const initSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.FRONTEND_URL, methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    // Each user joins a room identified by their userId
    socket.on('join', (userId: string) => {
      socket.join(`user:${userId}`);
    });
  });
};

export interface JobUpdate {
  jobId: string | undefined;
  type: string;
  status: string;
  error?: string;
}

export const emitJobUpdate = (userId: string, update: JobUpdate) => {
  io.to(`user:${userId}`).emit('job:update', update);
};
```

Frontend hook:

```typescript
// hooks/useJobSocket.ts
import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useJobStore } from '@/store/jobStore';

let socket: Socket;

export const useJobSocket = (userId: string) => {
  const { setJobStatus } = useJobStore();

  useEffect(() => {
    socket = io(import.meta.env.VITE_API_URL);
    socket.emit('join', userId);

    socket.on('job:update', (update) => {
      setJobStatus(update);
    });

    // Cleanup on unmount — no dangling subscriptions
    return () => {
      socket.off('job:update');
      socket.disconnect();
    };
  }, [userId]);
};
```

---

## API Endpoints

```
POST   /api/activities              — log a new activity
GET    /api/activities?date=&userId= — list today's activities
DELETE /api/activities/:id          — remove an activity

POST   /api/eod/generate            — trigger the full pipeline (dispatches INGEST)
GET    /api/reports?date=&userId=   — list reports
GET    /api/reports/:id             — get single report
PATCH  /api/reports/:id             — save edits to a report

GET    /api/jobs/:jobId             — poll job status (fallback if socket disconnects)
```

All responses follow the shape `{ success: boolean, message: string, data: T }`.

---

## Response Shape (Enforced by Middleware)

```typescript
// utils/response.ts
export const successResponse = <T>(data: T, message = 'Success') => ({
  success: true,
  message,
  data,
});

export const errorResponse = (message: string) => ({
  success: false,
  message,
  data: null,
});
```

---

## GitHub Contribution Workflow

This is how the team works together cleanly without stepping on each other.

### Branch Strategy

```
main              ← production only, protected, requires PR + review
staging           ← integration testing, merged from feature branches
feature/*         ← individual feature work
fix/*             ← bug fixes
chore/*           ← config, deps, CI changes
```

### Branch Naming Convention

```
feature/activity-input-ui
feature/ingest-worker
feature/summarize-worker
feature/validate-worker
feature/format-worker
feature/socket-realtime
feature/report-viewer
fix/bullmq-redis-connection
chore/docker-compose-setup
```

### PR Rules

- Every PR requires at least **one reviewer approval** before merge
- PRs merge into `staging`, not `main`
- `main` is only updated after staging passes
- PR title format: `[type] short description` — e.g., `[feature] Add ingest worker with BullMQ`
- PR description must include: what changed, how to test it, any env vars added

### Commit Convention (Conventional Commits)

```
feat: add ingest worker
feat: add summarize worker with Claude API
feat: add Zod validation in validate worker
fix: correct Redis maxRetriesPerRequest setting
chore: add docker-compose for local Redis + MongoDB
test: add unit tests for EOD report Zod schema
refactor: extract LLM service from summarize worker
docs: update README with worker architecture
```

### .github/PULL_REQUEST_TEMPLATE.md

```markdown
## What does this PR do?

## How to test locally

## Env vars added (if any)

## Checklist
- [ ] TypeScript compiles with no errors
- [ ] No console.log left in code
- [ ] Zod schema updated if LLM output shape changed
- [ ] Socket emit added if new job state introduced
- [ ] README updated if setup steps changed
```

### GitHub Issues → Task Breakdown

Each milestone below maps to a GitHub Issue. Team members self-assign issues. No two people work on the same file simultaneously to avoid merge conflicts.

---

## Build Milestones

### Milestone 0 — Foundation (Day 1, whole team)
**Goal:** Everyone can run the project locally. No features yet, just infra.

- [ ] `chore: init monorepo with pnpm workspaces`
- [ ] `chore: add docker-compose.yml` — Redis + MongoDB containers
- [ ] `chore: add .env.example` — all required env vars documented
- [ ] `chore: configure tsconfig paths` — `@/` alias working in both apps
- [ ] `chore: add Prettier + ESLint config`
- [ ] `chore: add README with setup instructions`

Everyone clones, runs `docker compose up`, runs `pnpm install`, and confirms it starts.

**Who does what:**
- Person A: monorepo scaffold + pnpm workspaces
- Person B: docker-compose + env setup
- Person C: tsconfig paths + lint config

---

### Milestone 1 — Data Layer (Day 2)
**Goal:** MongoDB connected, models defined, basic CRUD working via Postman.

- [ ] `feat: add MongoDB connection config`
- [ ] `feat: add Activity model + repository`
- [ ] `feat: add Report model + repository`
- [ ] `feat: add Job model + repository`
- [ ] `feat: add activity CRUD routes + controller + service`
- [ ] `test: verify activity POST + GET via Postman`

**Who does what:**
- Person A: Activity model + repository + controller
- Person B: Report + Job models + repositories
- Person C: Express router setup + error middleware

---

### Milestone 2 — BullMQ + Redis Setup (Day 3, critical learning milestone)
**Goal:** Understand how BullMQ works. Get the queue and a single worker running end-to-end.

- [ ] `feat: add Redis IORedis connection`
- [ ] `feat: define eod-queue with defaultJobOptions`
- [ ] `feat: add INGEST dispatcher function`
- [ ] `feat: add INGEST worker` — fetches activities from MongoDB, logs to console
- [ ] `feat: add Job model status tracking` — QUEUED → RUNNING → SUCCEEDED
- [ ] `chore: add Bull Board UI` — visual queue inspector at `/admin/queues`

**Everyone pairs on this milestone.** It is the most important learning session of the project. Walk through:

- How a job is added to Redis via `eodQueue.add()`
- How the Worker picks it up and calls the processor function
- How `job.data` carries the payload between jobs
- How `attempts` + `backoff` handles retries automatically
- What Bull Board shows — pending, active, completed, failed jobs

Once the INGEST worker works and Bull Board shows green, milestone is complete.

**Who does what:**
- Person A: Redis config + queue definition + dispatcher functions
- Person B: INGEST worker processor + Job status tracking
- Person C: Bull Board setup + test the full dispatch-to-completion flow

---

### Milestone 3 — Full Pipeline (Days 4–5)
**Goal:** All 4 workers chained. Claude called. Zod validation enforced.

- [ ] `feat: add SUMMARIZE worker` — calls Claude API with activity content
- [ ] `feat: add EOD report Zod schema`
- [ ] `feat: add VALIDATE worker` — Zod validates Claude output, retries with error context
- [ ] `feat: add FORMAT worker` — JSON → Markdown, saves Report to MongoDB
- [ ] `feat: add llmService` — Claude API wrapper with retry-aware prompt
- [ ] `test: trigger full pipeline, confirm report in MongoDB`

**Who does what:**
- Person A: SUMMARIZE worker + llmService
- Person B: VALIDATE worker + Zod schema
- Person C: FORMAT worker + formatter utility + Report repository save

---

### Milestone 4 — Real-time + API (Day 6)
**Goal:** Socket.io pushes job updates to frontend. REST API complete.

- [ ] `feat: add Socket.io server`
- [ ] `feat: add emitJobUpdate calls in all 4 workers`
- [ ] `feat: add POST /api/eod/generate endpoint` — triggers INGEST dispatch
- [ ] `feat: add GET /api/reports endpoint`
- [ ] `feat: add PATCH /api/reports/:id` — save user edits
- [ ] `feat: add GET /api/jobs/:jobId` — polling fallback

**Who does what:**
- Person A: Socket.io server + emitJobUpdate integration
- Person B: EOD generate endpoint + report endpoints
- Person C: Job status endpoint + error handling middleware

---

### Milestone 5 — Frontend (Days 7–8)
**Goal:** Working UI. Add activities, trigger generation, see live status, read report.

- [ ] `feat: add ActivityInput component` — text area + submit
- [ ] `feat: add ActivityList component` — React Query, shows today's activities
- [ ] `feat: add GenerateButton component` — POST to /api/eod/generate
- [ ] `feat: add JobStatusBar component` — Zustand store + Socket.io hook
- [ ] `feat: add useJobSocket hook` — connects socket, listens for job:update
- [ ] `feat: add ReportViewer component` — renders Markdown, editable textarea
- [ ] `feat: add Dashboard page` — composes all components

**Who does what:**
- Person A: ActivityInput + ActivityList + React Query hooks
- Person B: JobStatusBar + useJobSocket + Zustand store
- Person C: ReportViewer + Dashboard page layout

---

### Milestone 6 — Scheduling + Polish (Day 9)
**Goal:** 6PM auto-trigger. Edge cases handled. Bull Board secured.

- [ ] `feat: add node-cron 6PM trigger` — dispatches INGEST for all active users
- [ ] `fix: handle "no activities" edge case gracefully`
- [ ] `fix: handle Claude API timeout / rate limit`
- [ ] `chore: add Bull Board basic auth`
- [ ] `chore: add production build scripts`
- [ ] `docs: update README with architecture diagram`

---

### Milestone 7 — Testing (Day 10)
**Goal:** Critical path covered by tests.

- [ ] `test: unit test Zod EOD schema` — valid + invalid shapes
- [ ] `test: unit test formatter` — JSON → Markdown output
- [ ] `test: integration test full pipeline` — mock Claude, assert report saved
- [ ] `test: test retry behavior` — mock Claude to fail twice, succeed on third
- [ ] `test: Socket.io emits verified` — assert emitJobUpdate called with correct args

---

## Environment Variables

```bash
# .env.example

# Server
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# MongoDB
MONGO_URI=mongodb://localhost:27017/eod-reports

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Claude API
ANTHROPIC_API_KEY=sk-ant-...

# Auth (simple API key for internal tool)
API_SECRET_KEY=your-secret-key
```

---

## Docker Compose (Local Dev)

```yaml
# docker-compose.yml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data

  mongodb:
    image: mongo:7
    ports:
      - '27017:27017'
    volumes:
      - mongo_data:/data/db

volumes:
  redis_data:
  mongo_data:
```

Run: `docker compose up -d`
Stop: `docker compose down`

---

## Definition of Done (Per Feature)

A feature is complete only when ALL of the following are true:

- [ ] TypeScript compiles with zero errors (`pnpm tsc --noEmit`)
- [ ] No `any` types unless explicitly justified in a comment
- [ ] No `console.log` in production code — use `logger.ts`
- [ ] All LLM output validated by Zod before MongoDB insert
- [ ] Every slow operation (>2s) has a Job record tracking its state
- [ ] Socket.io emit fires on every job state change
- [ ] API returns `{ success, message, data }` shape on all routes
- [ ] PR has at least one reviewer approval
- [ ] Tested manually on local Docker setup before PR opened
- [ ] No direct commits to `main` or `staging` — PRs only

---

## What You Will Learn By Building This

**BullMQ + Redis fundamentals:**
- Why `maxRetriesPerRequest: null` is required
- How queues, workers, and jobs are separate concepts
- How to chain jobs (one worker dispatches the next job)
- How retry + exponential backoff works automatically
- How Bull Board visualizes your entire queue state
- How to run multiple workers with different concurrency limits
- How delayed jobs enable scheduling

**Multi-service architecture:**
- How to separate concerns across controller → service → repository → worker
- Why workers must not import from controllers (one-way dependency)
- How a shared Redis connection is managed across multiple files
- How Socket.io rooms target specific users without broadcasting to everyone

**Team + GitHub workflow:**
- How branch naming prevents confusion at scale
- How PR templates make reviews faster
- How Conventional Commits make changelogs automatic
- Why staging exists as a buffer before production
- How to split a feature into parallel tasks so 3 people don't block each other

---

## Things Not to Build (Keep It Focused)

- No user authentication system — use a simple API key for now
- No multi-team admin panel
- No PDF export of reports
- No Slack integration on day 1 — manual activity input only
- No analytics or reporting charts
- No mobile app

Add these after the core pipeline works reliably.