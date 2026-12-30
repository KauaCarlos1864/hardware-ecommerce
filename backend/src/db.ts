import 'dotenv/config';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL ?? '';
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (connectionString !== '' &&
    !connectionString.includes('localhost') &&
    !connectionString.includes('127.0.0.1'));

export const pool = new Pool({
  connectionString,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
});
