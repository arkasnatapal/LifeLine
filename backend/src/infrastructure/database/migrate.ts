import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

// Neon best practice: run DDL migrations over the unpooled direct connection when available.
const migrationUrl = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL || env.DATABASE_POOL_URL;
const needsSsl = Boolean(
  migrationUrl && (migrationUrl.includes('neon.tech') || migrationUrl.includes('sslmode=require'))
);
const pool = migrationUrl
  ? new Pool({
      connectionString: migrationUrl,
      max: 2,
      connectionTimeoutMillis: 15_000,
      ...(needsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    })
  : null;

const MIGRATION_FILES = [
  'database/schemas/000_extensions_and_schemas.sql',
  'database/migrations/001_identity_and_daily_life.sql',
  'database/migrations/002_academics_fitness_nutrition_health.sql',
  'database/migrations/003_journal_relationships_planning.sql',
  'database/migrations/004_intelligence_voice_integrations_audit.sql',
  'database/migrations/005_hybrid_intelligence.sql',
  'database/indexes/001_performance_indexes.sql',
  'database/policies/001_row_level_security.sql',
  'database/functions/001_utility_and_outbox_functions.sql',
  'database/views/001_analytics_views.sql',
];

async function runMigrations() {
  if (!pool) {
    console.error('[migrate] DATABASE_URL is not configured. Aborting migration run.');
    process.exit(1);
  }
  const client = await pool.connect();
  try {
    for (const relPath of MIGRATION_FILES) {
      const fullPath = path.resolve(process.cwd(), relPath);
      const sql = fs.readFileSync(fullPath, 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex').slice(0, 16);

      if (relPath !== MIGRATION_FILES[0]) {
        const exists = await client.query(
          'SELECT checksum FROM public.schema_migrations WHERE version = $1',
          [relPath]
        );
        if (exists.rowCount && exists.rowCount > 0) {
          console.log(`[migrate] skip ${relPath} (already applied)`);
          continue;
        }
      }

      console.log(`[migrate] applying ${relPath}...`);
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO public.schema_migrations (version, checksum) VALUES ($1, $2) ON CONFLICT (version) DO NOTHING',
        [relPath, checksum]
      );
      await client.query('COMMIT');
      console.log(`[migrate] applied ${relPath}`);
    }
    console.log('[migrate] all migrations complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[migrate] failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
