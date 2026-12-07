require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const { JWT_SECRET } = require('./config');
const { requireAuth, requireRole } = require('./auth');

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// --- AUTHENTICATION ---
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1 AND is_active = TRUE', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    await pool.query('UPDATE users SET last_active = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, role: user.role, name: user.name, id: user.id, staff_id: user.staff_id, image_data: user.image_data });
  } catch (err) { console.error(err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ id: req.user.id, name: req.user.name, role: req.user.role });
});

// --- USER MANAGEMENT ---
app.post('/api/users', requireAuth, requireRole('director', 'manager'), async (req, res) => {
  const { name, email, password, role, phone, address, image_data } = req.body;

  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Name, email, password, and role are required' });
  if (!/^[a-zA-Z\s\-]+$/.test(name.trim())) return res.status(400).json({ error: 'Name can only contain letters, spaces, and hyphens' });
  if (!phone || !/^\d{11}$/.test(phone)) return res.status(400).json({ error: 'Phone number must be exactly 11 digits' });

  const allowedRoles = req.user.role === 'director' ? ['cashier', 'staff', 'manager'] : ['cashier', 'staff'];
  if (!allowedRoles.includes(role)) return res.status(403).json({ error: 'You do not have permission to create this role' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const staff_id = `STF-${randomId}`;

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, created_by, staff_id, phone, address, image_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, name, email, role, staff_id`,
      [name.trim(), email, hash, role, req.user.id, staff_id, phone, address, image_data]
    );
    await pool.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'CREATE_USER', { new_user: result.rows[0] }]);
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err);
    if (err.code === '23505') return res.status(409).json({ error: 'Email or Staff ID already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/users', requireAuth, requireRole('director', 'manager'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, email, role, created_at, staff_id, phone, address, image_data, last_active,
      CASE WHEN last_active >= NOW() - INTERVAL '5 minutes' THEN true ELSE false END as is_online
      FROM users WHERE is_active = TRUE ORDER BY is_online DESC, created_at DESC
    `);
    res.json(result.rows);
  } catch (err) { console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/users/:id', requireAuth, requireRole('director', 'manager'), async (req, res) => {
  const { id } = req.params;
  if (Number(id) === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
  try {
    const check = await pool.query('SELECT role FROM users WHERE id = $1 AND is_active = TRUE', [id]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    if (req.user.role === 'manager' && check.rows[0].role === 'director') return res.status(403).json({ error: 'Managers cannot delete Directors' });

    await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [id]);
    await pool.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'DELETE_USER', { deleted_user_id: id }]);
    res.json({ message: 'User deleted successfully' });
  } catch (err) { console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- SERVICES ---
app.get('/api/services', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, official_fee, center_fee, total_fee, is_active FROM services WHERE is_active = TRUE ORDER BY name');
    res.json(result.rows);
  } catch (err) { console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/services', requireAuth, requireRole('director'), async (req, res) => {
  const { name, official_fee, center_fee } = req.body;
  if (!name || name.trim() === '') return res.status(400).json({ error: 'Service name cannot be empty' });
  if (Number(official_fee) < 0 || Number(center_fee) < 0) return res.status(400).json({ error: 'Fees cannot be negative numbers' });

  try {
    const check = await pool.query('SELECT id FROM services WHERE name ILIKE $1 AND is_active = TRUE', [name.trim()]);
    if (check.rows.length > 0) return res.status(409).json({ error: 'A service with this name already exists' });

    const result = await pool.query(
      `INSERT INTO services (name, official_fee, center_fee) VALUES ($1, $2, $3) RETURNING id, name, official_fee, center_fee, total_fee`,
      [name.trim(), official_fee || 0, center_fee || 0]
    );
    await pool.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'CREATE_SERVICE', result.rows[0]]);
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err);
    res.status(500).json({ error: 'Server error while creating service' });
  }
});

// --- PENDING CHANGES ---
app.post('/api/pending-changes', requireAuth, requireRole('manager', 'director'), async (req, res) => {
  const { service_id, change_type, new_data } = req.body;
  if (!['add', 'edit', 'delete'].includes(change_type)) return res.status(400).json({ error: 'change_type must be add, edit, or delete' });
  if (!new_data || typeof new_data !== 'object') return res.status(400).json({ error: 'new_data must be an object' });
  try {
    const result = await pool.query(
      `INSERT INTO pending_changes (service_id, change_type, new_data, proposed_by) VALUES ($1, $2, $3, $4) RETURNING id, service_id, change_type, new_data, status, created_at`,
      [service_id || null, change_type, new_data, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.get('/api/pending-changes', requireAuth, requireRole('director'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT pc.id, pc.service_id, s.name AS service_name, pc.change_type, pc.new_data, pc.status, pc.created_at, u.name AS proposed_by_name
       FROM pending_changes pc LEFT JOIN services s ON s.id = pc.service_id LEFT JOIN users u ON u.id = pc.proposed_by
       WHERE pc.status = 'PENDING' ORDER BY pc.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.post('/api/pending-changes/:id/approve', requireAuth, requireRole('director'), async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const pending = await client.query(`SELECT * FROM pending_changes WHERE id = $1 AND status = 'PENDING' FOR UPDATE`, [id]);
    if (pending.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Pending change not found' }); }
    const change = pending.rows[0];
    const data = change.new_data;

    if (change.change_type === 'add') {
      await client.query(`INSERT INTO services (name, official_fee, center_fee) VALUES ($1, $2, $3)`, [data.name, data.official_fee || 0, data.center_fee || 0]);
    } else if (change.change_type === 'edit') {
      await client.query(`UPDATE services SET name = COALESCE($1, name), official_fee = COALESCE($2, official_fee), center_fee = COALESCE($3, center_fee), updated_at = NOW() WHERE id = $4`, [data.name, data.official_fee, data.center_fee, change.service_id]);
    } else if (change.change_type === 'delete') {
      await client.query('UPDATE services SET is_active = FALSE, updated_at = NOW() WHERE id = $1', [change.service_id]);
    }
    await client.query(`UPDATE pending_changes SET status = 'APPROVED', approved_by = $1, reviewed_at = NOW() WHERE id = $2`, [req.user.id, id]);
    await client.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'APPROVE_CHANGE', { pending_id: id }]);
    await client.query('COMMIT');
    res.json({ message: 'Change approved and applied' });
  } catch (err) { console.error(err);
    await client.query('ROLLBACK'); res.status(500).json({ error: 'Server error' });
  } finally { client.release(); }
});

app.post('/api/pending-changes/:id/reject', requireAuth, requireRole('director'), async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(`UPDATE pending_changes SET status = 'REJECTED', approved_by = $1, reviewed_at = NOW() WHERE id = $2 AND status = 'PENDING' RETURNING id`, [req.user.id, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Pending change not found' });
    res.json({ message: 'Change rejected' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// --- TRANSACTIONS ---
app.post('/api/transactions', requireAuth, requireRole('cashier', 'manager', 'director'), async (req, res) => {
  const { candidate_name, candidate_phone, items } = req.body;
  if (!candidate_name || candidate_name.trim() === '') return res.status(400).json({ error: 'Candidate name is required' });
  if (!/^[a-zA-Z\s\-]+$/.test(candidate_name.trim())) return res.status(400).json({ error: 'Name can only contain letters, spaces, and hyphens' });
  if (!candidate_phone || !/^\d{11}$/.test(candidate_phone)) return res.status(400).json({ error: 'Phone number must be exactly 11 digits' });
  if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'At least one service must be selected' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const generatedIds = [];

    for (const item of items) {
      let official_fee = 0, center_fee = 0, serviceName = item.custom_service_name;
      if (item.service_id) {
        const svc = await client.query('SELECT name, official_fee, center_fee FROM services WHERE id = $1 AND is_active = TRUE', [item.service_id]);
        if (svc.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: `Service not found` }); }
        official_fee = Number(svc.rows[0].official_fee);
        center_fee = Number(svc.rows[0].center_fee);
        serviceName = svc.rows[0].name;
      } else {
        if (Number(item.custom_official_fee) < 0 || Number(item.custom_center_fee) < 0) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Fees cannot be negative' }); }
        official_fee = Number(item.custom_official_fee || 0);
        center_fee = Number(item.custom_center_fee || 0);
      }
      const total_amount = official_fee + center_fee;
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const lastIdRes = await client.query(`SELECT candidate_id FROM transactions WHERE candidate_id LIKE $1 ORDER BY id DESC LIMIT 1`, [`CBT-${todayStr}-%`]);

      let seq = 1;
      if (lastIdRes.rows.length > 0) seq = parseInt(lastIdRes.rows[0].candidate_id.split('-')[2], 10) + 1;
      const candidate_id = `CBT-${todayStr}-${String(seq).padStart(3, '0')}`;

      const insertRes = await client.query(
        `INSERT INTO transactions (candidate_id, candidate_name, candidate_phone, service_id, custom_service_name, official_fee, center_fee, total_amount, cashier_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PAID') RETURNING id, candidate_id, service_id, custom_service_name, total_amount, status, created_at`,
        [candidate_id, candidate_name.trim(), candidate_phone.trim(), item.service_id || null, item.custom_service_name || null, official_fee, center_fee, total_amount, req.user.id]
      );
      generatedIds.push({ ...insertRes.rows[0], service_name: serviceName });
    }
    await client.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'CREATE_TRANSACTION_BATCH', { candidate: candidate_name, ids: generatedIds }]);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Transactions created successfully', transactions: generatedIds });
  } catch (err) { console.error(err);
    await client.query('ROLLBACK'); res.status(500).json({ error: 'Server error while creating transactions' });
  } finally { client.release(); }
});

// THE CRITICAL CHANGE IS HERE (Data isolation for Staff)
app.get('/api/transactions', requireAuth, async (req, res) => {
  try {
    let query, params = [];
    
    if (req.user.role === 'cashier') {
      // Cashier sees only their own generated transactions
      query = `SELECT t.*, s.name AS service_name, u.name AS cashier_name, st.name AS staff_name FROM transactions t LEFT JOIN services s ON s.id = t.service_id LEFT JOIN users u ON u.id = t.cashier_id LEFT JOIN users st ON st.id = t.staff_id WHERE t.cashier_id = $1 ORDER BY t.created_at DESC`;
      params = [req.user.id];
    } else if (req.user.role === 'staff') {
      // Staff sees ONLY the transactions they have completed
      query = `SELECT t.*, s.name AS service_name, u.name AS cashier_name, st.name AS staff_name FROM transactions t LEFT JOIN services s ON s.id = t.service_id LEFT JOIN users u ON u.id = t.cashier_id LEFT JOIN users st ON st.id = t.staff_id WHERE t.staff_id = $1 ORDER BY t.created_at DESC`;
      params = [req.user.id];
    } else {
      // Director and Manager see EVERYTHING
      query = `SELECT t.*, s.name AS service_name, u.name AS cashier_name, st.name AS staff_name FROM transactions t LEFT JOIN services s ON s.id = t.service_id LEFT JOIN users u ON u.id = t.cashier_id LEFT JOIN users st ON st.id = t.staff_id ORDER BY t.created_at DESC`;
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.get('/api/transactions/:candidateId', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, s.name AS service_name, u.name AS cashier_name, st.name AS staff_name, st.staff_id AS staff_staff_id
       FROM transactions t LEFT JOIN services s ON s.id = t.service_id LEFT JOIN users u ON u.id = t.cashier_id LEFT JOIN users st ON st.id = t.staff_id WHERE t.candidate_id = $1`,
      [req.params.candidateId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction not found' });
    res.json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.patch('/api/transactions/:id/complete', requireAuth, requireRole('staff', 'manager', 'director'), async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `UPDATE transactions SET status = 'COMPLETED', staff_id = $1, completed_at = NOW() WHERE id = $2 AND status IN ('PAID', 'PROCESSING') RETURNING id, candidate_id, status, staff_id, completed_at`,
      [req.user.id, id]
    );
    if (result.rows.length === 0) return res.status(409).json({ error: 'This transaction has already been completed or does not exist.' });
    await pool.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'COMPLETE_TRANSACTION', result.rows[0]]);
    res.json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// --- EXPENSES ---
app.post('/api/expenses', requireAuth, requireRole('cashier', 'director'), async (req, res) => {
  const { title, amount, period } = req.body;
  if (!title || Number(amount) <= 0) return res.status(400).json({ error: 'Valid title and positive amount required' });
  
  let interval;
  if (period === 'daily') interval = '1 day';
  else if (period === 'weekly') interval = '7 days';
  else if (period === 'monthly') interval = '30 days';
  else interval = '365 days';

  try {
    const revenueRes = await pool.query(`SELECT COALESCE(SUM(center_fee), 0) AS total_center_revenue FROM transactions WHERE status = 'COMPLETED' AND created_at >= NOW() - INTERVAL '${interval}'`);
    const totalRevenue = Number(revenueRes.rows[0].total_center_revenue);

    const expenseRes = await pool.query(`SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE created_at >= NOW() - INTERVAL '${interval}'`);
    const totalExpenses = Number(expenseRes.rows[0].total_expenses);

    if ((totalExpenses + Number(amount)) > totalRevenue) {
      return res.status(400).json({ error: `Insufficient funds! The center has only made ₦${totalRevenue.toLocaleString()} in profit for this ${period}, but expenses would total ₦${(totalExpenses + Number(amount)).toLocaleString()}.` });
    }

    const result = await pool.query(`INSERT INTO expenses (title, amount, recorded_by) VALUES ($1, $2, $3) RETURNING id, title, amount, created_at`, [title, Number(amount), req.user.id]);
    await pool.query('INSERT INTO audit_logs (user_id, action, detail) VALUES ($1, $2, $3)', [req.user.id, 'ADD_EXPENSE', result.rows[0]]);
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.get('/api/expenses', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`SELECT e.id, e.title, e.amount, e.created_at, u.name AS recorded_by_name FROM expenses e LEFT JOIN users u ON u.id = e.recorded_by ORDER BY e.created_at DESC`);
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// --- DASHBOARD ---
app.get('/api/dashboard/summary', requireAuth, requireRole('director', 'manager'), async (req, res) => {
  const { period } = req.query;
  if (!['daily', 'weekly', 'monthly', 'yearly'].includes(period)) return res.status(400).json({ error: 'Invalid period' });

  let dateTrunc, interval;
  if (period === 'daily') { dateTrunc = 'day'; interval = '30 days'; }
  else if (period === 'weekly') { dateTrunc = 'week'; interval = '12 weeks'; }
  else if (period === 'monthly') { dateTrunc = 'month'; interval = '12 months'; }
  else { dateTrunc = 'year'; interval = '5 years'; }

  try {
    const grouped = await pool.query(`SELECT DATE_TRUNC('${dateTrunc}', created_at) AS bucket, COUNT(*)::int AS transaction_count, COALESCE(SUM(total_amount), 0) AS total_revenue, COALESCE(SUM(center_fee), 0) AS total_center_fee, COALESCE(SUM(official_fee), 0) AS total_official_fee FROM transactions WHERE status = 'COMPLETED' AND created_at >= NOW() - INTERVAL '${interval}' GROUP BY bucket ORDER BY bucket ASC`);
    const overall = await pool.query(`SELECT COUNT(*)::int AS transaction_count, COALESCE(SUM(total_amount), 0) AS total_revenue, COALESCE(SUM(center_fee), 0) AS total_center_fee, COALESCE(SUM(official_fee), 0) AS total_official_fee FROM transactions WHERE status = 'COMPLETED' AND created_at >= NOW() - INTERVAL '${interval}'`);
    const byService = await pool.query(`SELECT COALESCE(s.name, t.custom_service_name) AS service_name, COUNT(*)::int AS transaction_count, COALESCE(SUM(t.total_amount), 0) AS total_revenue, COALESCE(SUM(t.center_fee), 0) AS total_center_fee FROM transactions t LEFT JOIN services s ON s.id = t.service_id WHERE t.status = 'COMPLETED' AND t.created_at >= NOW() - INTERVAL '${interval}' GROUP BY COALESCE(s.name, t.custom_service_name) ORDER BY total_revenue DESC`);
    const totalExpenses = await pool.query(`SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE created_at >= NOW() - INTERVAL '${interval}'`);

    const centerRevenue = Number(overall.rows[0].total_center_fee);
    const expenses = Number(totalExpenses.rows[0].total_expenses);
    const netProfit = centerRevenue - expenses;

    res.json({ period, grouped: grouped.rows, overall: { ...overall.rows[0], total_expenses: expenses, net_profit: netProfit }, by_service: byService.rows });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.get('/api/dashboard/staff-performance', requireAuth, requireRole('director', 'manager'), async (req, res) => {
  const { period } = req.query;
  if (!['daily', 'weekly', 'monthly', 'yearly'].includes(period)) return res.status(400).json({ error: 'Invalid period' });

  let interval;
  if (period === 'daily') interval = '30 days';
  else if (period === 'weekly') interval = '12 weeks';
  else if (period === 'monthly') interval = '12 months';
  else interval = '5 years';

  try {
    const result = await pool.query(`
      SELECT u.name AS staff_name, u.staff_id AS staff_id, COUNT(t.id)::int AS transaction_count, COALESCE(SUM(t.center_fee), 0) AS total_center_revenue
      FROM transactions t JOIN users u ON u.id = t.staff_id
      WHERE t.status = 'COMPLETED' AND t.created_at >= NOW() - INTERVAL '${interval}'
      GROUP BY u.name, u.staff_id ORDER BY total_center_revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server running on port ${process.env.PORT || 3000}`);
});
