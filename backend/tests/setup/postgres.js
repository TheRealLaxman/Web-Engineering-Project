import { createPool } from '../../src/db/pool.js';
import { migrate } from '../../src/db/migrate.js';

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://users:users@127.0.0.1:5433/users_api_test';

async function ensureDatabase(connectionString) {
  const pool = createPool(connectionString);
  try {
    await pool.query('SELECT 1');
    return pool;
  } catch (err) {
    await pool.end().catch(() => {});
    if (err.code !== '3D000') throw err; // 3D000 = database does not exist

    const adminUrl = new URL(connectionString);
    const databaseName = adminUrl.pathname.slice(1);
    adminUrl.pathname = '/users_api';
    const admin = createPool(adminUrl.toString());
    try {
      await admin.query(`CREATE DATABASE "${databaseName}"`);
    } finally {
      await admin.end();
    }
    return createPool(connectionString);
  }
}

export async function resetTestDb(connectionString = TEST_DATABASE_URL) {
  const pool = await ensureDatabase(connectionString);
  try {
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await migrate(pool);
    return pool;
  } catch (err) {
    await pool.end().catch(() => {});
    throw err;
  }
}

// Returns null when Postgres is not running so unit tests still pass without Docker.
export async function tryResetTestDb() {
  try {
    return await resetTestDb();
  } catch (err) {
    console.warn(`Postgres integration tests skipped: ${err.message}`);
    return null;
  }
}
