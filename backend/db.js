require('dotenv').config();
const { Pool } = require('pg');

function useSsl(connectionString) {
  if (process.env.DB_SSL === 'true') return true;
  if (process.env.DB_SSL === 'false') return false;
  // Hosted databases need SSL; a local one usually does not.
  return !/@(localhost|127\.0\.0\.1)(:|\/|$)/.test(connectionString || '');
}

let pool;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: useSsl(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : false,
  });
} else {
  pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });
}

module.exports = pool;
