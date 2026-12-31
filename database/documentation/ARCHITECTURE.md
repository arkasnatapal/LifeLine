# LIFELINE — Database Architecture & Operations

## 1. Polyglot Persistence Strategy

| Store | Responsibility | Source of Truth? |
|---|---|---|
| **PostgreSQL 15+ (Neon / standard PG)** | All structured user, activity, academic, fitness, nutrition, health, journal, relationship, planning, AI metadata, voice prefs, integration, notification, and audit data. | **Yes** |
| **pgvector (inside PostgreSQL)** | Semantic embeddings for `intelligence.ai_memories` and optional journal retrieval (`vector(1536)` with HNSW cosine index). | Derived from `ai_memories` |
| **Redis (optional / BullMQ)** | Caching, rate limiting, short-lived session/conversation state, background job queues, idempotency locks. | **No** |
| **Cloudflare R2 / S3-compatible** | Journal attachments, images, optional voice audio (only on explicit opt-in), exports. Accessed via signed URLs. | Binary payload only (metadata in PG) |

ClickHouse is intentionally deferred until historical analytical volume justifies a dedicated OLAP warehouse.

## 2. Logical Domain Schemas

`identity`, `daily_life`, `academics`, `fitness`, `nutrition`, `health`, `journal`, `relationships`, `planning`, `intelligence`, `integrations`, `notifications`, `audit`.

## 3. Entity-Relationship Overview

```mermaid
erDiagram
  USERS ||--|| USER_PROFILES : has
  USERS ||--|| USER_PREFERENCES : configures
  USERS ||--|| VOICE_PREFERENCES : configures
  USERS ||--o{ ACTIVITIES : logs
  USERS ||--o{ ACADEMIC_SUBJECTS : studies
  ACADEMIC_SUBJECTS ||--o{ ACADEMIC_TOPICS : contains
  ACADEMIC_SUBJECTS ||--o{ STUDY_SESSIONS : records
  USERS ||--o{ WORKOUTS : logs
  WORKOUTS ||--o{ WORKOUT_EXERCISES : includes
  WORKOUT_EXERCISES ||--o{ WORKOUT_SETS : measures
  USERS ||--o{ MEALS : logs
  USERS ||--o{ SLEEP_LOGS : tracks
  USERS ||--o{ MOOD_LOGS : tracks
  USERS ||--o{ JOURNAL_ENTRIES : writes
  USERS ||--o{ PEOPLE : remembers
  PEOPLE ||--o{ INTERACTIONS : logs
  USERS ||--o{ GOALS : pursues
  GOALS ||--o{ MILESTONES : decomposes
  GOALS ||--o{ TASKS : drives
  USERS ||--o{ AI_CONVERSATIONS : chats
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
  USERS ||--o{ AI_MEMORIES : owns
  AI_MEMORIES ||--o{ AI_MEMORY_EMBEDDINGS : embeds
  USERS ||--o{ EVENT_OUTBOX : emits
```

## 4. Multi-Tenant Isolation & Security

- Every personal table carries `user_id UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE`.
- PostgreSQL **Row-Level Security (RLS)** is enabled and forced (`FORCE ROW LEVEL SECURITY`) on all personal tables using `current_setting('app.current_user_id', true)::uuid`.
- Backend always wraps user-scoped queries inside `withUserContext(userId, fn)` which runs `SET LOCAL app.current_user_id = $1`.
- Sensitive journal entries default to `allow_ai_read = FALSE`.
- Voice recordings default to `retain_raw_audio = FALSE` and voice output defaults to `voice_output_enabled = FALSE`.
- Audit logs explicitly forbid storing raw passwords, tokens, journal bodies, or private relationship notes.

## 5. Transactional Outbox Pattern

Critical writes invoke `integrations.enqueue_event(...)` inside the same database transaction as the entity write. Background workers poll `integrations.event_outbox WHERE status IN ('pending','failed')`, process idempotently using `idempotency_key`, and update analytics / AI observations / eligible notifications with retry backoff.

## 6. Backup, Recovery & Migration Rollback

- **Automated Backups**: Enable daily Neon/RDS snapshots with Point-in-Time Recovery (PITR) retention of 7–30 days.
- **Migration Rollback**: Prefer forward-only expand-and-contract migrations in production. For urgent rollbacks, restore from pre-migration snapshot or run the paired revert script in staging first.
- **Deletion Strategy**: Call `identity.purge_user_data(user_id)` to cascade-delete all relational rows + embeddings and return `object_keys_to_delete` so the worker removes corresponding R2/S3 objects and flushes Redis keys.
- **Environments**: Separate credentials and databases strictly across `development`, `testing`, `staging`, and `production`.
