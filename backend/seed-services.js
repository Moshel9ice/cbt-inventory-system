require('dotenv').config();
const pool = require('./db');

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

async function seed() {
  for (const s of services) {
    const exists = await pool.query(
      'SELECT id FROM services WHERE name = $1',
      [s.name]
    );
    if (exists.rows.length > 0) {
      console.log('Skipped (exists):', s.name);
      continue;
    }
    const result = await pool.query(
      `INSERT INTO services (name, official_fee, center_fee)
       VALUES ($1, $2, $3)
       RETURNING id, name, official_fee, center_fee, total_fee`,
      [s.name, s.official_fee, s.center_fee]
    );
    console.log('Added:', result.rows[0].name, '→ total', result.rows[0].total_fee);
  }
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
