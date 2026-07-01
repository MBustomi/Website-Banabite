const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

const ORDERS_FILE = path.join(__dirname, '../data/orders.json');
const PROMOS_FILE = path.join(__dirname, '../data/promos.json');

function readOrders()  { return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')); }
function saveOrders(d) { fs.writeFileSync(ORDERS_FILE, JSON.stringify(d, null, 2)); }
function readPromos()  { return JSON.parse(fs.readFileSync(PROMOS_FILE, 'utf8')); }
function savePromos(d) { fs.writeFileSync(PROMOS_FILE, JSON.stringify(d, null, 2)); }

// ── POST /api/orders  — buat pesanan baru ──────────────────
router.post('/', (req, res) => {
  const { items, customerName, phone, address, deliveryMethod, notes, promoCode } = req.body;

  // Validasi dasar
  if (!items || items.length === 0)
    return res.status(400).json({ error: 'Keranjang kosong.' });
  if (!customerName || !phone)
    return res.status(400).json({ error: 'Nama dan nomor HP wajib diisi.' });

  // Hitung subtotal
  const subtotal = items.reduce((s, i) => s + (i.price * i.qty), 0);
  const delivery = deliveryMethod === 'pickup' ? 0 : 5000;
  let   discount = 0;
  let   promoUsed = null;

  // Validasi & terapkan promo
  if (promoCode) {
    const promos = readPromos();
    const promo  = promos.find(p => p.code === promoCode.toUpperCase() && p.active);
    if (promo) {
      discount  = promo.type === 'percent'
        ? Math.round(subtotal * promo.value / 100)
        : promo.value;
      promoUsed = promo.code;
      promo.used++;
      savePromos(promos);
    }
  }

  const total = subtotal + delivery - discount;

  // Buat order
  const orders = readOrders();
  const orderId = `BB-${Date.now().toString().slice(-5)}${Math.floor(Math.random()*10)}`;

  const order = {
    id: orderId,
    status: 'pending',           // pending → diproses → siap → selesai
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    customer: { name: customerName, phone, address: address || '-' },
    deliveryMethod: deliveryMethod || 'delivery',
    items,
    notes: notes || '',
    promo: promoUsed,
    subtotal,
    delivery,
    discount,
    total,
    timeline: [
      { status: 'pending', time: new Date().toISOString(), note: 'Pesanan diterima' }
    ]
  };

  orders.push(order);
  saveOrders(orders);

  // Kirim response
  return res.status(201).json({
    success: true,
    orderId,
    message: 'Pesanan berhasil dibuat!',
    order
  });
});

// ── GET /api/orders  — daftar semua pesanan (admin) ────────
router.get('/', (req, res) => {
  const { status, date } = req.query;
  let orders = readOrders();

  if (status) orders = orders.filter(o => o.status === status);
  if (date)   orders = orders.filter(o => o.createdAt.startsWith(date));

  // Urutkan terbaru dulu
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ total: orders.length, orders });
});

// ── GET /api/orders/:id  — detail satu pesanan ─────────────
router.get('/:id', (req, res) => {
  const order = readOrders().find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  res.json(order);
});

// ── PATCH /api/orders/:id/status  — ubah status ───────────
const VALID_STATUS = ['pending', 'diproses', 'siap', 'selesai', 'dibatalkan'];

router.patch('/:id/status', (req, res) => {
  const { status, note } = req.body;
  if (!VALID_STATUS.includes(status))
    return res.status(400).json({ error: `Status tidak valid. Pilihan: ${VALID_STATUS.join(', ')}` });

  const orders = readOrders();
  const order  = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });

  order.status    = status;
  order.updatedAt = new Date().toISOString();
  order.timeline.push({
    status,
    time: new Date().toISOString(),
    note: note || `Status diubah ke: ${status}`
  });

  saveOrders(orders);
  res.json({ success: true, order });
});

// ── GET /api/orders/stats/summary  — ringkasan statistik ──
router.get('/stats/summary', (req, res) => {
  const orders = readOrders();
  const today  = new Date().toISOString().slice(0, 10);

  const todayOrders = orders.filter(o => o.createdAt.startsWith(today));
  const revenue     = orders.filter(o => o.status === 'selesai').reduce((s, o) => s + o.total, 0);
  const todayRev    = todayOrders.filter(o => o.status === 'selesai').reduce((s, o) => s + o.total, 0);

  // Item terlaris
  const itemCount = {};
  orders.forEach(o => o.items.forEach(i => {
    itemCount[i.name] = (itemCount[i.name] || 0) + i.qty;
  }));
  const topItems = Object.entries(itemCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, qty]) => ({ name, qty }));

  res.json({
    totalOrders:  orders.length,
    todayOrders:  todayOrders.length,
    totalRevenue: revenue,
    todayRevenue: todayRev,
    byStatus: VALID_STATUS.reduce((acc, s) => {
      acc[s] = orders.filter(o => o.status === s).length;
      return acc;
    }, {}),
    topItems
  });
});

module.exports = router;
