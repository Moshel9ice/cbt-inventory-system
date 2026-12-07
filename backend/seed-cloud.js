const { Client } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Read from environment variable, not hardcoded
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('ERROR: DATABASE_URL environment variable is missing.');
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false }
});

async function seed() {
  await client.connect();
  
  // 1. Create Director
  const hash = await bcrypt.hash(process.env.DIRECTOR_PASSWORD || 'ChangeMe123!', 10);
  await client.query(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ($1, $2, $3, 'director')
    ON CONFLICT (email) DO NOTHING
  `, ['Director', 'director@cbt.com', hash]);
  console.log('Director created (or already exists).');

  // 2. Create Services
  const services = [
    { name: 'Change of Course/Institution', official_fee: 1500, center_fee: 1000 },
    { name: 'JAMB Data Correction',         official_fee: 1500, center_fee: 1000 },
    { name: 'PostUTME',                     official_fee: 1500, center_fee: 500 },
    { name: 'Online Recruitment',           official_fee: 500,  center_fee: 500 },
    { name: 'NYSC Registration',            official_fee: 2000, center_fee: 1000 },
    { name: 'JAMB Result Printing',         official_fee: 0,    center_fee: 500 },
    { name: 'JAMB Admission Letter',        official_fee: 500,  center_fee: 500 },
    { name: 'JAMB Upload of Result',        official_fee: 1000, center_fee: 500 },
    { name: 'NERD Registration',            official_fee: 1000, center_fee: 500 },
    { name: 'WAEC Result Acceptance',       official_fee: 1000, center_fee: 500 },
    { name: 'School Fees Payment',          official_fee: 0,    center_fee: 500 },
    { name: 'Remita RRR Generation',        official_fee: 0,    center_fee: 500 },
    { name: 'NECO Result Payment/Printing', official_fee: 1000, center_fee: 500 },
  ];

  for (const s of services) {
    await client.query(`
      INSERT INTO services (name, official_fee, center_fee)
      VALUES ($1, $2, $3)
      ON CONFLICT DO NOTHING
    `, [s.name, s.official_fee, s.center_fee]);
  }
  console.log('Services created (or already exist).');

  await client.end();
  console.log('SUCCESS: Cloud database seeded!');
}

seed().catch(err => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
