require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function seed() {
  const name = 'Director';
  const email = 'director@cbt.com';
  const plainPassword = process.env.DIRECTOR_PASSWORD || 'ChangeMe123!';

  const hash = await bcrypt.hash(plainPassword, 10);

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'director')
     ON CONFLICT (email) DO NOTHING`,
    [name, email, hash]
  );

  console.log('Director created:', email);
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
