const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

const PROMOS_FILE = path.join(__dirname, '../data/promos.json');
function readPromos()  { return JSON.parse(fs.readFileSync(PROMOS_FILE, 'utf8')); }
function savePromos(d) { fs.writeFileSync(PROMOS_FILE, JSON.stringify(d, null, 2)); }

// ── POST /api/promo/validate  — cek kode promo ─────────────
router.post('/validate', (req, res) => {
  const { code, subtotal } = req.body;
  if (!code) return res.status(400).json({ valid: false, message: 'Kode promo kosong.' });

  const promos = readPromos();
  const promo  = promos.find(p => p.code === code.toUpperCase() && p.active);

  if (!promo) return res.json({ valid: false, message: 'Kode promo tidak valid atau sudah tidak aktif.' });

  const discount = promo.type === 'percent'
    ? Math.round((subtotal || 0) * promo.value / 100)
    : promo.value;

  return res.json({
    valid: true,
    code: promo.code,
    type: promo.type,
    value: promo.value,
    discount,
    message: promo.type === 'percent'
      ? `Promo ${promo.value}% berhasil diterapkan!`
      : `Promo diskon Rp ${promo.value.toLocaleString('id-ID')} berhasil diterapkan!`
  });
});

// ── GET /api/promo  — daftar semua promo (admin) ───────────
router.get('/', (_, res) => res.json(readPromos()));

// ── POST /api/promo  — tambah promo baru (admin) ──────────
router.post('/', (req, res) => {
  const { code, type, value } = req.body;
  if (!code || !type || value === undefined)
    return res.status(400).json({ error: 'code, type, value wajib diisi.' });
  if (!['percent', 'fixed'].includes(type))
    return res.status(400).json({ error: 'type harus "percent" atau "fixed".' });

  const promos = readPromos();
  if (promos.find(p => p.code === code.toUpperCase()))
    return res.status(409).json({ error: 'Kode promo sudah ada.' });

  const newPromo = { code: code.toUpperCase(), type, value: Number(value), active: true, used: 0 };
  promos.push(newPromo);
  savePromos(promos);
  res.status(201).json({ success: true, promo: newPromo });
});

// ── PATCH /api/promo/:code/toggle  — aktif/nonaktif ───────
router.patch('/:code/toggle', (req, res) => {
  const promos = readPromos();
  const promo  = promos.find(p => p.code === req.params.code.toUpperCase());
  if (!promo) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
  promo.active = !promo.active;
  savePromos(promos);
  res.json({ success: true, code: promo.code, active: promo.active });
});

module.exports = router;
