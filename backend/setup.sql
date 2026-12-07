-- CBT Inventory System schema. Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('cashier','staff','manager','director')),
  created_by INTEGER REFERENCES users(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS staff_id VARCHAR(20) UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS image_data TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active TIMESTAMP;

CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  official_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  center_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_fee NUMERIC(12,2) GENERATED ALWAYS AS (official_fee + center_fee) STORED,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pending_changes (
  id SERIAL PRIMARY KEY,
  service_id INTEGER REFERENCES services(id),
  change_type VARCHAR(10) NOT NULL CHECK (change_type IN ('add','edit','delete')),
  new_data JSONB NOT NULL,
  proposed_by INTEGER REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  approved_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  reviewed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  candidate_id VARCHAR(50) UNIQUE NOT NULL,
  service_id INTEGER REFERENCES services(id),
  custom_service_name VARCHAR(200),
  official_fee NUMERIC(12,2) NOT NULL,
  center_fee NUMERIC(12,2) NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL,
  cashier_id INTEGER REFERENCES users(id),
  staff_id INTEGER REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'PAID' CHECK (status IN ('PAID','PROCESSING','COMPLETED','FAILED')),
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS candidate_name VARCHAR(100);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS candidate_phone VARCHAR(20);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  recorded_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  detail JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
