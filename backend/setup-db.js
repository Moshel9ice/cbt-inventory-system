// Creates all tables from setup.sql. Safe to run repeatedly: npm run db:setup
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('./db');

(async () => {
  try {
    await pool.query(fs.readFileSync(path.join(__dirname, 'setup.sql'), 'utf8'));
    console.log('Database tables are ready.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    console.error('Check your .env settings and that the database exists (e.g. CREATE DATABASE cbt_inventory;).');
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
