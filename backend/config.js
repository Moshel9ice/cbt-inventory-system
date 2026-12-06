// Central place for secrets so every file behaves the same way.
const isProd = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProd) {
    console.error('FATAL: JWT_SECRET must be set in production.');
    process.exit(1);
  }
  // Local development only: random per run, so there is no guessable default.
  // Logins reset when the server restarts unless you set JWT_SECRET in .env.
  jwtSecret = require('crypto').randomBytes(48).toString('hex');
  console.warn('WARNING: JWT_SECRET not set. Using a temporary secret (logins reset on restart).');
}

module.exports = { JWT_SECRET: jwtSecret, isProd };
