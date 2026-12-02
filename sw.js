/* Service worker Kasbon Anggaran Proyek.
   - Cangkang aplikasi (HTML/CSS/JS/ikon) disimpan saat dipasang → buka instan, juga tanpa sinyal.
   - Permintaan ke Google Apps Script TIDAK pernah dilayani dari cache (data selalu segar; cache data ada di IndexedDB aplikasi).
   - Font Google: cache-first saat berjalan. Naikkan VERSI setiap merilis perubahan frontend. */
const VERSI = 'kasbon-v1.1.1';
const CANGKANG = [
  './', './index.html', './manifest.json', './css/app.css?v=1.1.1',
  './js/config.js?v=1.1.1', './js/lib/qrcode.js?v=1.1.1', './js/lib/xlsx-mini.js?v=1.1.1', './js/core.js?v=1.1.1', './js/shell.js?v=1.1.1',
  './js/kasbon.js?v=1.1.1', './js/lapangan.js?v=1.1.1', './js/analitik.js?v=1.1.1', './js/admin.js?v=1.1.1', './js/cetak.js?v=1.1.1', './js/main.js?v=1.1.1',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(CANGKANG)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI && k.indexOf('kasbon-') === 0).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // POST ke GAS langsung ke jaringan
  const url = new URL(req.url);
  if (/(^|\.)script\.google(usercontent)?\.com$/.test(url.hostname)) return; // data & verifikasi QR: selalu jaringan
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSI + '-font').then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // config.js: jaringan dulu supaya perubahan GAS_URL langsung terpakai
  if (/\/js\/config\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(res => { caches.open(VERSI).then(c => c.put(req, res.clone())); return res; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // navigasi: cangkang dari cache (SPA hash router)
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then(hit => hit || fetch(req)).catch(() => fetch(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const salin = res.clone(); caches.open(VERSI).then(c => c.put(req, salin)); }
    return res;
  })));
});
