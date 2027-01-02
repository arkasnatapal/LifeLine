import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

const connectionString = env.DATABASE_POOL_URL || env.DATABASE_URL;
const needsSsl = Boolean(
  connectionString && (connectionString.includes('neon.tech') || connectionString.includes('sslmode=require'))
);

export const pool = connectionString
  ? new Pool({
      connectionString,
      max: env.DATABASE_POOL_MAX,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ...(needsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    })
  : null;

/**
 * Executes a callback inside a PostgreSQL transaction scoped to a single user
 * via `SET LOCAL app.current_user_id` so Row-Level Security (RLS) enforces isolation.
 */
export async function withUserContext<T>(
  userId: string,
  fn: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  if (!pool) {
    throw new Error('PostgreSQL connection is not configured (DATABASE_URL missing).');
  }
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(userId)) {
    throw new Error('Invalid userId UUID for RLS context.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (env.ENABLE_RLS_CONTEXT) {
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
    }
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  latencyMs?: number;
  error?: string;
}> {
  if (!pool) {
    return { configured: false, connected: false, error: 'DATABASE_URL not set' };
  }
  const start = Date.now();
  try {
    await pool.query('SELECT 1');
    return { configured: true, connected: true, latencyMs: Date.now() - start };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : 'Unknown database error',
    };
  }
}
