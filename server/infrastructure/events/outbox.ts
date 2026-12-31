import type pg from 'pg';

export type DomainEventType =
  | 'ACTIVITY_CREATED'
  | 'ACTIVITY_STARTED'
  | 'ACTIVITY_COMPLETED'
  | 'STUDY_SESSION_FINISHED'
  | 'WORKOUT_COMPLETED'
  | 'MEAL_LOGGED'
  | 'WATER_LOGGED'
  | 'SLEEP_RECORDED'
  | 'MOOD_RECORDED'
  | 'GOAL_UPDATED'
  | 'TASK_COMPLETED'
  | 'JOURNAL_ENTRY_CREATED';

export interface OutboxEventInput {
  userId: string;
  eventType: DomainEventType;
  aggregateType: string;
  aggregateId: string;
  idempotencyKey: string;
  payload?: Record<string, unknown>;
}

/**
 * Persists a domain event inside the caller's active PostgreSQL transaction.
 * Guarantees zero drift between entity writes and background worker delivery.
 */
export async function enqueueOutboxEvent(
  client: pg.PoolClient,
  event: OutboxEventInput
): Promise<string | null> {
  const res = await client.query<{ id: string | null }>(
    `SELECT integrations.enqueue_event($1, $2, $3, $4, $5, $6::jsonb) AS id`,
    [
      event.userId,
      event.eventType,
      event.aggregateType,
      event.aggregateId,
      event.idempotencyKey,
      JSON.stringify(event.payload ?? {}),
    ]
  );
  return res.rows[0]?.id ?? null;
}
