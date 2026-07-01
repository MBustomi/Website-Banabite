const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');

const ORDERS_FILE = path.join(__dirname, '../data/orders.json');
const PROMOS_FILE = path.join(__dirname, '../data/promos.json');
function readOrders() { return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')); }
function readPromos() { return JSON.parse(fs.readFileSync(PROMOS_FILE, 'utf8')); }

const STATUS_COLOR = {
  pending:     '#E67E22',
  diproses:    '#3498DB',
  siap:        '#8E44AD',
  selesai:     '#27AE60',
  dibatalkan:  '#C0392B',
};

function fmtRp(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }
function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ── GET /admin  — dashboard HTML ───────────────────────────
router.get('/', (req, res) => {
  const orders = readOrders().sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
  const promos = readPromos();
  const today  = new Date().toISOString().slice(0,10);

  const todayOrders = orders.filter(o => o.createdAt.startsWith(today));
  const totalRev    = orders.filter(o=>o.status==='selesai').reduce((s,o)=>s+o.total,0);
  const todayRev    = todayOrders.filter(o=>o.status==='selesai').reduce((s,o)=>s+o.total,0);
  const pending     = orders.filter(o=>o.status==='pending').length;
  const diproses    = orders.filter(o=>o.status==='diproses').length;

  const orderRows = orders.slice(0, 50).map(o => `
    <tr onclick="location='/admin/order/${o.id}'" style="cursor:pointer">
      <td><code>${o.id}</code></td>
      <td>${o.customer.name}</td>
      <td>${o.customer.phone}</td>
      <td>${o.items.map(i=>`${i.emoji||'🍌'}${i.name}×${i.qty}`).join(', ')}</td>
      <td>${fmtRp(o.total)}</td>
      <td><span class="badge" style="background:${STATUS_COLOR[o.status]||'#999'}">${o.status}</span></td>
      <td>${fmtTime(o.createdAt)}</td>
    </tr>`).join('');

  const promoRows = promos.map(p => `
    <tr>
      <td><code>${p.code}</code></td>
      <td>${p.type==='percent'?p.value+'%':fmtRp(p.value)}</td>
      <td>${p.used}</td>
      <td><span class="badge" style="background:${p.active?'#27AE60':'#999'}">${p.active?'Aktif':'Nonaktif'}</span></td>
      <td>
        <button onclick="togglePromo('${p.code}')" class="act-btn">${p.active?'Nonaktifkan':'Aktifkan'}</button>
      </td>
    </tr>`).join('');

  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>BanaBite Admin</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Segoe UI',sans-serif;background:#f0f2f5;color:#1a1a18}
    header{background:#1A1A18;color:#FAF7F2;padding:0 32px;height:56px;display:flex;align-items:center;justify-content:space-between}
    header h1{font-size:18px;letter-spacing:2px} header h1 span{color:#C8A96E}
    .tag{font-size:11px;background:#C8A96E;color:#1A1A18;padding:2px 8px;border-radius:20px;font-weight:700}
    .container{max-width:1300px;margin:0 auto;padding:28px 24px}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:28px}
    .card{background:#fff;border-radius:10px;padding:20px 24px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
    .card .label{font-size:11px;letter-spacing:1px;color:#6B6560;text-transform:uppercase;margin-bottom:6px}
    .card .value{font-size:26px;font-weight:700;color:#1A1A18}
    .card .sub{font-size:12px;color:#6B6560;margin-top:4px}
    .card.gold .value{color:#C8A96E}
    h2{font-size:15px;font-weight:700;letter-spacing:1px;margin-bottom:14px;color:#1A1A18}
    .section{background:#fff;border-radius:10px;padding:22px 24px;box-shadow:0 1px 4px rgba(0,0,0,.08);margin-bottom:24px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th{text-align:left;padding:8px 12px;background:#f8f6f2;font-size:11px;letter-spacing:1px;color:#6B6560;border-bottom:1px solid #e8e3dc}
    td{padding:10px 12px;border-bottom:1px solid #f0ede8;vertical-align:middle}
    tr:hover td{background:#faf9f7}
    .badge{display:inline-block;padding:3px 10px;border-radius:20px;color:#fff;font-size:11px;font-weight:700;letter-spacing:.5px}
    code{background:#f0f2f5;padding:2px 6px;border-radius:4px;font-size:12px}
    .act-btn{padding:4px 12px;border:1px solid #C8A96E;background:transparent;color:#C8A96E;border-radius:4px;cursor:pointer;font-size:12px;font-weight:600;transition:all .2s}
    .act-btn:hover{background:#C8A96E;color:#fff}
    .form-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}
    .form-row input,.form-row select{padding:8px 12px;border:1px solid #e8e3dc;border-radius:6px;font-size:13px;background:#fafaf8;flex:1;min-width:140px}
    .form-row button{padding:8px 20px;background:#C8A96E;color:#1A1A18;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:13px}
    .notif{display:none;padding:10px 16px;border-radius:6px;font-size:13px;margin-bottom:14px;font-weight:500}
    .notif.ok{background:#d4edda;color:#155724;display:block}
    .notif.err{background:#f8d7da;color:#721c24;display:block}
    @media(max-width:768px){.stats{grid-template-columns:1fr 1fr}.form-row{flex-direction:column}}
  </style>
</head>
<body>
<header>
  <h1>BANA<span>BITE</span> <span class="tag">ADMIN</span></h1>
  <span style="font-size:12px;opacity:.6">${new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span>
</header>

<div class="container">

  <!-- STATISTIK -->
  <div class="stats">
    <div class="card">
      <div class="label">Pesanan Hari Ini</div>
      <div class="value">${todayOrders.length}</div>
      <div class="sub">Total: ${orders.length} pesanan</div>
    </div>
    <div class="card gold">
      <div class="label">Pendapatan Hari Ini</div>
      <div class="value">${fmtRp(todayRev)}</div>
      <div class="sub">Total: ${fmtRp(totalRev)}</div>
    </div>
    <div class="card">
      <div class="label">Menunggu Diproses</div>
      <div class="value" style="color:#E67E22">${pending}</div>
      <div class="sub">Diproses: ${diproses}</div>
    </div>
    <div class="card">
      <div class="label">Selesai Hari Ini</div>
      <div class="value" style="color:#27AE60">${todayOrders.filter(o=>o.status==='selesai').length}</div>
      <div class="sub">Dibatalkan: ${orders.filter(o=>o.status==='dibatalkan').length}</div>
    </div>
  </div>

  <!-- FILTER STATUS -->
  <div class="section">
    <h2>📋 PESANAN MASUK</h2>
    <div class="form-row" style="margin-bottom:16px">
      <select id="filterStatus" onchange="filterOrders()">
        <option value="">Semua Status</option>
        <option value="pending">Pending</option>
        <option value="diproses">Diproses</option>
        <option value="siap">Siap</option>
        <option value="selesai">Selesai</option>
        <option value="dibatalkan">Dibatalkan</option>
      </select>
      <input type="date" id="filterDate" onchange="filterOrders()">
      <button onclick="location.reload()">🔄 Refresh</button>
    </div>
    <div style="overflow-x:auto">
      <table id="ordersTable">
        <thead><tr>
          <th>ID</th><th>Nama</th><th>HP</th><th>Item</th><th>Total</th><th>Status</th><th>Waktu</th>
        </tr></thead>
        <tbody>${orderRows || '<tr><td colspan="7" style="text-align:center;padding:24px;color:#999">Belum ada pesanan</td></tr>'}</tbody>
      </table>
    </div>
  </div>

  <!-- PROMO -->
  <div class="section">
    <h2>🎟️ KODE PROMO</h2>
    <div id="promoNotif" class="notif"></div>
    <div class="form-row">
      <input id="newCode"  placeholder="Kode (cth: HEMAT10)" style="text-transform:uppercase">
      <select id="newType">
        <option value="percent">Persen (%)</option>
        <option value="fixed">Nominal (Rp)</option>
      </select>
      <input id="newValue" type="number" placeholder="Nilai (cth: 10 atau 5000)">
      <button onclick="addPromo()">+ Tambah Promo</button>
    </div>
    <div style="overflow-x:auto">
      <table>
        <thead><tr><th>Kode</th><th>Diskon</th><th>Dipakai</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody id="promoBody">${promoRows}</tbody>
      </table>
    </div>
  </div>

</div>

<script>
function filterOrders() {
  const status = document.getElementById('filterStatus').value;
  const date   = document.getElementById('filterDate').value;
  let url = '/api/orders?';
  if (status) url += 'status=' + status + '&';
  if (date)   url += 'date=' + date;
  fetch(url).then(r=>r.json()).then(data => {
    const tbody = document.querySelector('#ordersTable tbody');
    if (!data.orders.length) { tbody.innerHTML='<tr><td colspan="7" style="text-align:center;padding:24px;color:#999">Tidak ada pesanan</td></tr>'; return; }
    tbody.innerHTML = data.orders.map(function(o){
      var colors = {pending:'#E67E22',diproses:'#3498DB',siap:'#8E44AD',selesai:'#27AE60',dibatalkan:'#C0392B'};
      return '<tr onclick="location=\'/admin/order/'+o.id+'\'" style="cursor:pointer">' +
        '<td><code>'+o.id+'</code></td>' +
        '<td>'+o.customer.name+'</td>' +
        '<td>'+o.customer.phone+'</td>' +
        '<td>'+o.items.map(function(i){return (i.emoji||'🍌')+i.name+'×'+i.qty;}).join(', ')+'</td>' +
        '<td>Rp '+o.total.toLocaleString('id-ID')+'</td>' +
        '<td><span class="badge" style="background:'+(colors[o.status]||'#999')+'">'+o.status+'</span></td>' +
        '<td>'+new Date(o.createdAt).toLocaleString('id-ID')+'</td>' +
        '</tr>';
    }).join('');
  });
}

function togglePromo(code) {
  fetch('/api/promo/'+code+'/toggle',{method:'PATCH'})
    .then(r=>r.json()).then(d => { if(d.success) location.reload(); });
}

function addPromo() {
  const code  = document.getElementById('newCode').value.trim();
  const type  = document.getElementById('newType').value;
  const value = document.getElementById('newValue').value;
  const notif = document.getElementById('promoNotif');
  if (!code||!value) { notif.textContent='Isi semua kolom promo.'; notif.className='notif err'; return; }
  fetch('/api/promo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,type,value:Number(value)})})
    .then(r=>r.json()).then(d => {
      if (d.success) { notif.textContent='Promo berhasil ditambahkan!'; notif.className='notif ok'; setTimeout(()=>location.reload(),1000); }
      else { notif.textContent=d.error||'Gagal.'; notif.className='notif err'; }
    });
}

// Auto refresh setiap 30 detik
setTimeout(()=>location.reload(), 30000);
</script>
</body>
</html>`);
});

// ── GET /admin/order/:id  — detail pesanan ─────────────────
router.get('/order/:id', (req, res) => {
  const orders = readOrders();
  const o = orders.find(x => x.id === req.params.id);
  if (!o) return res.status(404).send('<h2>Pesanan tidak ditemukan.</h2>');

  const STATUS = ['pending','diproses','siap','selesai','dibatalkan'];
  const STATUS_COLOR = {pending:'#E67E22',diproses:'#3498DB',siap:'#8E44AD',selesai:'#27AE60',dibatalkan:'#C0392B'};

  const itemRows = o.items.map(i=>`
    <tr>
      <td>${i.emoji||'🍌'} ${i.name}</td>
      <td>${i.qty}</td>
      <td>Rp ${i.price.toLocaleString('id-ID')}</td>
      <td>Rp ${(i.price*i.qty).toLocaleString('id-ID')}</td>
    </tr>`).join('');

  const timelineRows = o.timeline.map(t=>`
    <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px">
      <span class="badge" style="background:${STATUS_COLOR[t.status]||'#999'};white-space:nowrap">${t.status}</span>
      <div>
        <div style="font-size:13px">${t.note}</div>
        <div style="font-size:11px;color:#999">${new Date(t.time).toLocaleString('id-ID')}</div>
      </div>
    </div>`).join('');

  res.send(`<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pesanan ${o.id} — BanaBite Admin</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',sans-serif;background:#f0f2f5;color:#1a1a18}
  header{background:#1A1A18;color:#FAF7F2;padding:0 32px;height:56px;display:flex;align-items:center;gap:16px}
  header a{color:#C8A96E;font-size:13px;text-decoration:none} header h1{font-size:16px;letter-spacing:2px}
  .container{max-width:900px;margin:28px auto;padding:0 24px;display:grid;grid-template-columns:1fr 320px;gap:20px}
  .card{background:#fff;border-radius:10px;padding:22px 24px;box-shadow:0 1px 4px rgba(0,0,0,.08);margin-bottom:16px}
  h2{font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#6B6560;margin-bottom:14px;padding-bottom:8px;border-bottom:1px solid #f0ede8}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;padding:7px 10px;background:#f8f6f2;font-size:11px;letter-spacing:1px;color:#6B6560}
  td{padding:9px 10px;border-bottom:1px solid #f0ede8}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;color:#fff;font-size:11px;font-weight:700}
  .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-bottom:1px solid #f8f6f2}
  .row.total{font-weight:700;font-size:15px;border:none;margin-top:6px}
  select{width:100%;padding:9px 12px;border:1px solid #e8e3dc;border-radius:6px;font-size:13px;margin-bottom:8px}
  textarea{width:100%;padding:9px 12px;border:1px solid #e8e3dc;border-radius:6px;font-size:13px;resize:vertical;min-height:60px;margin-bottom:8px}
  button.btn{width:100%;padding:10px;background:#C8A96E;color:#1A1A18;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:13px}
  button.btn:hover{background:#b8945a}
  .notif{display:none;padding:8px 12px;border-radius:6px;font-size:13px;margin-bottom:10px;font-weight:500}
  .notif.ok{background:#d4edda;color:#155724;display:block}
  @media(max-width:700px){.container{grid-template-columns:1fr}}
</style></head><body>
<header>
  <a href="/admin">← Kembali</a>
  <h1>Detail Pesanan — <code style="color:#C8A96E">${o.id}</code></h1>
  <span class="badge" style="background:${STATUS_COLOR[o.status]};margin-left:auto">${o.status}</span>
</header>

<div class="container">
  <div>
    <!-- INFO PELANGGAN -->
    <div class="card">
      <h2>👤 Informasi Pelanggan</h2>
      <div class="row"><span>Nama</span><strong>${o.customer.name}</strong></div>
      <div class="row"><span>No. HP</span><strong>${o.customer.phone}</strong></div>
      <div class="row"><span>Alamat</span><span style="text-align:right;max-width:200px">${o.customer.address}</span></div>
      <div class="row"><span>Metode</span><strong>${o.deliveryMethod==='pickup'?'🏪 Ambil di Tempat':'🛵 Diantar'}</strong></div>
      ${o.notes?`<div class="row"><span>Catatan</span><em>${o.notes}</em></div>`:''}
      <div class="row"><span>Waktu Pesan</span><span>${new Date(o.createdAt).toLocaleString('id-ID')}</span></div>
    </div>

    <!-- ITEM PESANAN -->
    <div class="card">
      <h2>🛒 Item Pesanan</h2>
      <table>
        <thead><tr><th>Menu</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
        <tbody>${itemRows}</tbody>
      </table>
      <div style="margin-top:14px">
        <div class="row"><span>Subtotal</span><span>Rp ${o.subtotal.toLocaleString('id-ID')}</span></div>
        <div class="row"><span>Ongkir</span><span>Rp ${o.delivery.toLocaleString('id-ID')}</span></div>
        ${o.discount>0?`<div class="row" style="color:#27AE60"><span>Diskon (${o.promo})</span><span>- Rp ${o.discount.toLocaleString('id-ID')}</span></div>`:''}
        <div class="row total"><span>TOTAL</span><span>Rp ${o.total.toLocaleString('id-ID')}</span></div>
      </div>
    </div>

    <!-- TIMELINE -->
    <div class="card">
      <h2>📍 Riwayat Status</h2>
      ${timelineRows}
    </div>
  </div>

  <!-- PANEL AKSI -->
  <div>
    <div class="card">
      <h2>⚙️ Update Status</h2>
      <div id="notif" class="notif"></div>
      <select id="newStatus">
        ${STATUS.map(s=>`<option value="${s}"${s===o.status?' selected':''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`).join('')}
      </select>
      <textarea id="statusNote" placeholder="Catatan (opsional)..."></textarea>
      <button class="btn" onclick="updateStatus()">Simpan Status</button>
    </div>
    <div class="card" style="font-size:13px;line-height:1.8;color:#444">
      <h2>📊 Alur Status</h2>
      <div>🟠 <strong>Pending</strong> → pesanan masuk</div>
      <div>🔵 <strong>Diproses</strong> → dapur mulai masak</div>
      <div>🟣 <strong>Siap</strong> → menunggu kurir / pickup</div>
      <div>🟢 <strong>Selesai</strong> → pesanan diterima</div>
      <div>🔴 <strong>Dibatalkan</strong> → pesanan batal</div>
    </div>
  </div>
</div>

<script>
function updateStatus() {
  const status = document.getElementById('newStatus').value;
  const note   = document.getElementById('statusNote').value;
  const notif  = document.getElementById('notif');
  fetch('/api/orders/${o.id}/status',{
    method:'PATCH',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({status,note})
  }).then(r=>r.json()).then(d=>{
    if(d.success){notif.textContent='Status berhasil diperbarui!';notif.className='notif ok';setTimeout(()=>location.reload(),1200);}
    else{notif.textContent=d.error||'Gagal.';notif.className='notif err';notif.style.display='block';}
  });
}
</script>
</body></html>`);
});

module.exports = router;
