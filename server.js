const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const ordersRouter = require('./routes/orders');
const promoRouter = require('./routes/promo');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Init data files jika belum ada
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(path.join(DATA_DIR, 'orders.json')))
  fs.writeFileSync(path.join(DATA_DIR, 'orders.json'), '[]');
if (!fs.existsSync(path.join(DATA_DIR, 'promos.json')))
  fs.writeFileSync(path.join(DATA_DIR, 'promos.json'), JSON.stringify([
    { code: 'DISKON20', type: 'percent', value: 20, active: true, used: 0 },
    { code: 'GRATIS5K',  type: 'fixed',   value: 5000, active: true, used: 0 }
  ], null, 2));

// ── Routes ──────────────────────────────────────────────────
app.use('/api/orders', ordersRouter);
app.use('/api/promo',  promoRouter);
app.use('/admin',      adminRouter);

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// ── Start ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🍌 BanaBite Backend berjalan di http://localhost:${PORT}`);
  console.log(`📋 Dashboard Admin: http://localhost:${PORT}/admin`);
});
