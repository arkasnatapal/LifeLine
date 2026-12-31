import fs from 'fs';
import path from 'path';
import { pool } from './pool.js';

async function runSeed() {
  if (!pool) {
    console.error('[seed] DATABASE_URL is not configured.');
    process.exit(1);
  }
  const sql = fs.readFileSync(
    path.resolve(process.cwd(), 'database/seeds/001_seed_reference_and_demo.sql'),
    'utf8'
  );
  try {
    await pool.query(sql);
    console.log('[seed] system reference data seeded successfully.');
  } finally {
    await pool.end();
  }
}

runSeed();
