import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

// DATE columns should come back as 'YYYY-MM-DD' strings, not JS Dates.
// Date objects would be shifted by the local timezone (e.g. Nepal +05:45).
pg.types.setTypeParser(1082, (value) => value);

/** Shared connection pool — create once per process. */
export function createPool(connectionString = config.databaseUrl) {
  return new Pool({
    connectionString,
    // Fail fast in tests / bad config instead of hanging.
    connectionTimeoutMillis: 5_000,
  });
}
