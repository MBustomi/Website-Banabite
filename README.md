# 🍌 BanaBite Backend

Backend API untuk website BanaBite — dibuat dengan **Node.js + Express**.
Data disimpan di file JSON lokal (tidak butuh database eksternal).

---

## 📁 Struktur Folder

```
banabite-backend/
├── server.js              ← Entry point utama
├── package.json
├── routes/
│   ├── orders.js          ← API pesanan
│   ├── promo.js           ← API kode promo
│   └── admin.js           ← Dashboard admin (HTML)
├── data/
│   ├── orders.json        ← Penyimpanan pesanan
│   └── promos.json        ← Penyimpanan kode promo
└── public/
    └── index.html         ← Frontend BanaBite (sudah terhubung ke backend)
```

---

## 🚀 Cara Menjalankan

### 1. Install dependencies
```bash
npm install
```

### 2. Jalankan server
```bash
# Mode produksi
npm start

# Mode development (auto-restart)
npm run dev
```

Server berjalan di: **http://localhost:3000**
Dashboard Admin: **http://localhost:3000/admin**

---

## 📋 Alur Pesanan

```
Customer pilih menu → Isi data → Klik "Pesan Sekarang"
         ↓
POST /api/orders  ← frontend kirim pesanan
         ↓
Backend simpan ke data/orders.json (status: pending)
         ↓
Admin buka /admin → lihat pesanan masuk
         ↓
Admin update status: diproses → siap → selesai
```

---

## 🔌 Daftar API Endpoint

### Pesanan

| Method | URL | Keterangan |
|--------|-----|------------|
| `POST` | `/api/orders` | Buat pesanan baru |
| `GET` | `/api/orders` | Lihat semua pesanan |
| `GET` | `/api/orders/:id` | Detail satu pesanan |
| `PATCH` | `/api/orders/:id/status` | Update status pesanan |
| `GET` | `/api/orders/stats/summary` | Statistik & ringkasan |

#### Contoh: Buat Pesanan Baru
```bash
POST /api/orders
Content-Type: application/json

{
  "customerName": "Budi Santoso",
  "phone": "081234567890",
  "address": "Jl. BSD No. 5, Tangerang",
  "deliveryMethod": "delivery",   // atau "pickup"
  "notes": "Jangan terlalu manis",
  "promoCode": "DISKON20",
  "items": [
    { "name": "Pisang Goreng Keju", "price": 15000, "qty": 2, "emoji": "🍌" },
    { "name": "Es Teh Manis",       "price": 5000,  "qty": 1, "emoji": "🍵" }
  ]
}
```

#### Contoh: Update Status Pesanan
```bash
PATCH /api/orders/BB-123456/status
Content-Type: application/json

{
  "status": "diproses",
  "note": "Dapur mulai memasak"
}
```

Status yang tersedia: `pending` → `diproses` → `siap` → `selesai` / `dibatalkan`

---

### Promo

| Method | URL | Keterangan |
|--------|-----|------------|
| `POST` | `/api/promo/validate` | Validasi kode promo |
| `GET` | `/api/promo` | Daftar semua promo |
| `POST` | `/api/promo` | Tambah promo baru |
| `PATCH` | `/api/promo/:code/toggle` | Aktif/nonaktifkan promo |

#### Kode Promo Default
| Kode | Diskon |
|------|--------|
| `DISKON20` | 20% dari subtotal |
| `GRATIS5K` | Rp 5.000 flat |

---

## 🖥️ Dashboard Admin

Buka **http://localhost:3000/admin** di browser.

Fitur:
- 📊 Statistik pesanan hari ini & total pendapatan
- 📋 Daftar pesanan real-time (auto-refresh 30 detik)
- 🔍 Filter pesanan berdasarkan status & tanggal
- ✏️ Update status pesanan dengan catatan
- 📍 Timeline riwayat status tiap pesanan
- 🎟️ Manajemen kode promo (tambah, aktifkan, nonaktifkan)

---

## 📦 Upgrade ke Database

Untuk produksi dengan banyak pesanan, disarankan upgrade ke:
- **SQLite** → `npm install better-sqlite3`
- **MongoDB** → `npm install mongoose`
- **MySQL/PostgreSQL** → `npm install sequelize`

Tinggal ganti fungsi `readOrders()` / `saveOrders()` di masing-masing route.

---

## 🔔 Notifikasi WhatsApp (Opsional)

Untuk kirim notifikasi ke admin saat ada pesanan masuk, tambahkan:
```bash
npm install axios
```
Lalu gunakan **Fonnte** atau **Wablas** API di fungsi `POST /api/orders`.
