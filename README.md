# CBT Center Inventory & Financial System

A full-stack web application designed for a JAMB CBT Center in Otukpo, Nigeria. It replaces manual bookkeeping with a secure, role-based platform for managing candidate registrations, payments, and financial reporting.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Recharts
- **Backend:** Node.js, Express, PostgreSQL
- **Security:** JWT, Bcrypt

## Project Structure
- `/backend` - Node.js/Express REST API and PostgreSQL logic
- `/frontend` - React dashboard

## Run it locally

**Prerequisites:** Node.js 20+ and PostgreSQL running on your machine.

### 1. Create the database
```bash
psql -U postgres -c "CREATE DATABASE cbt_inventory;"
```

### 2. Backend (http://localhost:3000)
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set DB_USER, DB_PASSWORD, DB_NAME and a JWT_SECRET
npm run db:setup            # creates all tables (safe to re-run)
npm run seed:director       # creates director@cbt.com
npm run seed:services       # optional: loads the standard services list
npm run dev
```

### 3. Frontend (http://localhost:5173) - in a second terminal
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server proxies `/api` to the backend on port 3000, so no frontend config is needed.

### 4. Log in
Open http://localhost:5173 and sign in as `director@cbt.com` with the password in your `.env`
(`DIRECTOR_PASSWORD`, default `ChangeMe123!`). **Change it after first login.**

## Troubleshooting
- `npm run db:test` checks the database connection.
- "password authentication failed": fix `DB_USER` / `DB_PASSWORD` in `backend/.env`.
- Login resets after restarting the backend: set `JWT_SECRET` in `backend/.env`.

## Production notes
Set `NODE_ENV=production`, a long random `JWT_SECRET` (the server refuses to start without it), and `DATABASE_URL` for a hosted database.
