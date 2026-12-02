/* =========================================================================
   KASBON ANGGARAN PROYEK — core.js
   Inti klien: util, API tahan jaringan (timeout, retry, reqId), penyimpanan (localStorage + IndexedDB),
   sinkron SWR berbasis versi data, router hash, komponen UI (toast, modal, laci, PIN), kompres foto, outbox offline.
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K = {};
  const CFG = K.CFG = window.APP_CONFIG || {};
  K.VERSI = '1.1.1';

  /* ---------- util ---------- */
  K.esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  K.rp = (n, opsi) => {
    const v = Math.round(Number(n) || 0);
    const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '-' : '') + (opsi === false ? '' : 'Rp ') + s;
  };
  K.rpS = n => { // ringkas: 48,5 jt / 1,2 M
    const v = Number(n) || 0, a = Math.abs(v);
    if (a >= 1e9) return 'Rp ' + (v / 1e9).toFixed(a >= 1e10 ? 1 : 2).replace('.', ',').replace(/,0+$/, '') + ' M';
    if (a >= 1e6) return 'Rp ' + (v / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' jt';
    if (a >= 1e3) return 'Rp ' + Math.round(v / 1e3) + ' rb';
    return K.rp(v);
  };
  K.angka = s => { const t = String(s || '').replace(/[^0-9,-]/g, '').replace(',', '.'); const n = Number(t); return isFinite(n) ? n : 0; };
  K.fmtAngka = n => (Number(n) || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  K.tgl = iso => { if (!iso) return '-'; const s = String(iso); return +s.slice(8, 10) + ' ' + BLN[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); };
  K.tglJam = iso => { if (!iso) return '-'; const s = String(iso).replace(' ', 'T'); return K.tgl(s) + ' ' + s.slice(11, 16); };
  K.bulan = ym => ym ? BLN_P[+String(ym).slice(5, 7) - 1] + ' ' + String(ym).slice(0, 4) : '-';
  K.hariIni = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); }; // WIB
  K.bulanIni = () => K.hariIni().slice(0, 7);
  K.tambahHari = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  K.selisihHari = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  K.relatif = iso => {
    if (!iso) return '';
    const t = Date.parse(String(iso).replace(' ', 'T') + (String(iso).length <= 10 ? 'T00:00:00' : '') + '+07:00');
    const m = Math.round((Date.now() - t) / 60000);
    if (isNaN(m)) return '';
    if (m < 1) return 'baru saja'; if (m < 60) return m + ' mnt lalu';
    const j = Math.round(m / 60); if (j < 24) return j + ' jam lalu';
    const h = Math.round(j / 24); if (h === 1) return 'kemarin'; if (h < 30) return h + ' hari lalu';
    return K.tgl(String(iso).slice(0, 10));
  };
  K.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  K.debounce = (fn, ms) => { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); }; };
  K.bandingKode = (a, b) => { const x = String(a).split('.'), y = String(b).split('.'); for (let i = 0; i < Math.max(x.length, y.length); i++) { if (x[i] === undefined) return -1; if (y[i] === undefined) return 1; const d = +x[i] - +y[i]; if (d) return d; } return 0; };
  K.kelompok = kode => { const s = String(kode).split('.'); return s[0] + '.000'; };
  K.terbilang = n => {
    n = Math.floor(Math.abs(Number(n) || 0));
    const sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const f = x => x < 12 ? sat[x] : x < 20 ? f(x - 10) + ' belas' : x < 100 ? f(Math.floor(x / 10)) + ' puluh ' + f(x % 10) : x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? f(Math.floor(x / 100)) + ' ratus ' + f(x % 100) : x < 2000 ? 'seribu ' + f(x - 1000) : x < 1e6 ? f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000) : x < 1e9 ? f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6) : x < 1e12 ? f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9) : f(Math.floor(x / 1e12)) + ' triliun ' + f(x % 1e12);
    const t = f(n).replace(/\s+/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah' : 'Nol rupiah';
  };
  K.ic = (nama, kelas) => '<span class="ms ' + (kelas || '') + '" aria-hidden="true">' + nama + '</span>';
  K.inisial = nama => String(nama || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  K.$ = (sel, root) => (root || document).querySelector(sel);
  K.$$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  K.el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  K.on = (root, ev, sel, fn) => root.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); });
  K.hash = obj => { const s = JSON.stringify(obj, (k, v) => k === '_t' ? undefined : v) || ''; let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };

  /* ---------- label & warna status ---------- */
  K.PERAN_NAMA = { PELAKSANA: 'Pelaksana', KABAG: 'Kabag / Manajer Proyek', COST_CONTROL: 'Cost Control', DIRUT: 'Direktur Utama', KEUANGAN: 'Keuangan', KASIR: 'Kasir', ADMIN: 'Admin', SUPER_ADMIN: 'Super Admin' };
  K.STATUS = {
    DRAF: ['Draf', 'c-draf'], MENUNGGU_KABAG: ['Menunggu Kabag', 'c-tunggu'], MENUNGGU_CC: ['Menunggu Cost Control', 'c-tunggu'],
    MENUNGGU_DIRUT: ['Menunggu Dirut', 'c-tunggu'], MENUNGGU_KEUANGAN: ['Menunggu Keuangan', 'c-tunggu'], REVISI: ['Revisi', 'c-revisi'],
    DITOLAK: ['Ditolak', 'c-tolak'], DIBATALKAN: ['Dibatalkan', 'c-draf'], DISETUJUI: ['Disetujui', 'c-setuju'], CAIR_SEBAGIAN: ['Cair Sebagian', 'c-sebagian'],
    CAIR_PENUH: ['Cair Penuh', 'c-penuh'], DILAPORKAN: ['Laporan Dikirim', 'c-lapor'], PENYELESAIAN: ['Penyelesaian Selisih', 'c-lapor'], SELESAI: ['Selesai', 'c-selesai']
  };
  K.STATUS_LAP = { MENUNGGU_KABAG: ['Laporan: Kabag', 'c-tunggu'], MENUNGGU_CC: ['Laporan: Cost Control', 'c-tunggu'], MENUNGGU_KEUANGAN: ['Laporan: Keuangan', 'c-tunggu'], MENUNGGU_KASIR: ['Laporan: Selisih (lama)', 'c-tunggu'], REVISI: ['Laporan Revisi', 'c-revisi'], SELESAI: ['Laporan Selesai', 'c-selesai'] };
  K.chip = st => { const x = K.STATUS[st] || [st, '']; return '<span class="chip ' + x[1] + '">' + K.esc(x[0]) + '</span>'; };
  K.chipLap = st => { const x = K.STATUS_LAP[st] || [st, '']; return '<span class="chip ' + x[1] + '">' + K.esc(x[0]) + '</span>'; };
  K.ALASAN_NK = { PENJUAL_TANPA_NOTA: 'Penjual tidak menyediakan nota', NOTA_HILANG: 'Nota hilang', NOTA_RUSAK: 'Nota rusak / tidak terbaca', LAINNYA: 'Lainnya' };

  /* ---------- penyimpanan ---------- */
  const LS = 'kasbon:v1:';
  K.ls = {
    get: (k, d) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* penuh / privat */ } },
    del: k => { try { localStorage.removeItem(LS + k); } catch (e) { } }
  };
  let dbP = null;
  K.db = () => dbP || (dbP = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('Tanpa IndexedDB'));
    const r = indexedDB.open('kasbon-anggaran', 1);
    r.onupgradeneeded = () => { const d = r.result; ['kv', 'img', 'outbox'].forEach(n => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const idb = (store, mode, fn) => K.db().then(d => new Promise((res, rej) => {
    const tx = d.transaction(store, mode); const st = tx.objectStore(store); const q = fn(st);
    tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
  }));
  K.idb = {
    get: (s, k) => idb(s, 'readonly', st => st.get(k)).catch(() => undefined),
    set: (s, k, v) => idb(s, 'readwrite', st => st.put(v, k)).catch(() => undefined),
    del: (s, k) => idb(s, 'readwrite', st => st.delete(k)).catch(() => undefined),
    all: s => K.db().then(d => new Promise(res => { const out = []; const tx = d.transaction(s, 'readonly'); const c = tx.objectStore(s).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out.push({ k: cur.key, v: cur.value }); cur.continue(); } else res(out); }; c.onerror = () => res(out); })).catch(() => []),
    clear: s => idb(s, 'readwrite', st => st.clear()).catch(() => undefined)
  };

  /* ---------- status aplikasi ---------- */
  K.s = { token: K.ls.get('token', ''), email: K.ls.get('email', ''), boot: null, snap: null, sinkronTerakhir: 0, detail: {}, pt: K.ls.get('pt', ''), online: navigator.onLine };
  const pendengar = {};
  K.dengar = (ev, fn) => { (pendengar[ev] = pendengar[ev] || []).push(fn); };
  K.siarkan = (ev, data) => (pendengar[ev] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } });

  /* ---------- API ---------- */
  K.siapServer = () => /^https?:\/\//.test(CFG.GAS_URL || '') || /^\//.test(CFG.GAS_URL || '');
  function GalatApi(code, message) { const e = new Error(message); e.code = code; return e; }
  K.api = async function (action, payload, opsi) {
    opsi = opsi || {};
    if (!K.siapServer()) throw GalatApi('KONFIG', 'Alamat server belum diisi di js/config.js.');
    const tulis = !!opsi.tulis;
    payload = Object.assign({}, payload || {});
    if (tulis && !payload._reqId) payload._reqId = K.uid();
    if (tulis && opsi.sesudah) payload._sesudah = opsi.sesudah; // data terbaru ikut dalam jawaban yang sama
    const body = JSON.stringify({ action: action, payload: payload, token: K.s.token });
    const maks = opsi.retry !== undefined ? opsi.retry : (tulis ? 2 : 2);
    const batas = opsi.timeout || (tulis ? 90000 : 25000);
    let galat;
    for (let coba = 0; coba <= maks; coba++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), batas);
      const t0 = performance.now();
      try {
        const res = await fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow', signal: ctrl.signal });
        clearTimeout(t);
        if (res.status >= 500 || res.status === 429) throw GalatApi('SERVER_SIBUK', 'Server sedang sibuk (' + res.status + ').');
        const j = await res.json();
        K.perf = { aksi: action, total: Math.round(performance.now() - t0), server: j.meta && j.meta.ms };
        if (j.meta && j.meta.token) { K.s.token = j.meta.token; K.ls.set('token', j.meta.token); }
        if (j.ok && opsi.sesudah && j.sesudah) K.terapkanSesudah(opsi.sesudah, j.sesudah, j.meta && j.meta.ver);
        if (j.meta && j.meta.ver && K.s.snap && j.meta.ver !== K.s.snap.ver && action !== 'data.snapshot' && action !== 'batch') K.sinkronNanti();
        if (!j.ok) {
          const e = GalatApi(j.error.code, j.error.message);
          if (e.code === 'UNAUTHORIZED' && action !== 'auth.login') { K.keluarLokal(); K.toast(e.message, 'bad'); }
          throw e;
        }
        K.setOnline(true);
        return opsi.lengkap ? j : j.data;
      } catch (e) {
        clearTimeout(t);
        galat = e;
        if (e.code && e.code !== 'SERVER_SIBUK') throw e; // galat aplikasi: jangan diulang
        if (e.name === 'AbortError') galat = GalatApi('TIMEOUT', 'Server tidak menjawab. Periksa koneksi.');
        else if (!e.code) galat = GalatApi('JARINGAN', 'Koneksi bermasalah. Coba lagi.');
        if (!navigator.onLine) { K.setOnline(false); break; }
        if (coba < maks) await new Promise(r => setTimeout(r, 700 * Math.pow(2, coba))); // tulis aman diulang karena reqId sama
      }
    }
    throw galat;
  };

  /** Daftar baca yang ikut dikirim bersama aksi tulis: detail kasbon (bila ada) + ringkasan data. */
  K.sesudahUntuk = no => (no ? [['kasbon.detail', { no: no }]] : []).concat([['data.snapshot', { ver: (K.s.snap && K.s.snap.ver) || '' }]]);
  /** Terapkan hasil _sesudah: detail disimpan dulu, lalu ringkasan (memicu gambar ulang halaman hidup). */
  K.terapkanSesudah = function (minta, hasil, ver) {
    let snap = null;
    minta.forEach((m, i) => {
      const r = hasil[i];
      if (!r || !r.ok) return;
      if (m[0] === 'kasbon.detail') {
        const d = r.data; d._t = Date.now(); d._ver = ver || ''; d._sesudah = Date.now();
        K.s.detail[m[1].no] = d;
        K.idb.set('kv', 'det:' + K.s.email + ':' + m[1].no, d);
      } else if (m[0] === 'data.snapshot') snap = r.data;
    });
    if (snap) K.terapkanData(null, snap);
  };
  K.setOnline = v => { if (K.s.online !== v) { K.s.online = v; K.siarkan('online', v); } };
  window.addEventListener('online', () => { K.setOnline(true); K.kirimOutbox(); K.sinkron(); });
  window.addEventListener('offline', () => K.setOnline(false));

  /* ---------- sesi & data ---------- */
  K.simpanSesi = (token, email) => { K.s.token = token; K.s.email = email; K.ls.set('token', token); K.ls.set('email', email); };
  K.keluarLokal = () => {
    K.s.token = ''; K.s.boot = null; K.s.snap = null; K.s.detail = {};
    K.ls.del('token');
    K.idb.del('kv', 'boot:' + K.s.email); K.idb.del('kv', 'snap:' + K.s.email);
    location.hash = '#/masuk';
  };
  K.muatLokal = async () => {
    if (!K.s.email) return false;
    const [boot, snap] = await Promise.all([K.idb.get('kv', 'boot:' + K.s.email), K.idb.get('kv', 'snap:' + K.s.email)]);
    if (boot) K.s.boot = boot;
    if (snap) K.s.snap = snap;
    return !!(boot && snap);
  };
  K.terapkanData = (boot, snap) => {
    let berubah = false;
    if (boot) { if (K.hash(boot) !== K.hash(K.s.boot)) berubah = true; K.s.boot = boot; K.idb.set('kv', 'boot:' + K.s.email, boot); }
    if (snap && !snap.sama) { berubah = true; K.s.snap = snap; K.idb.set('kv', 'snap:' + K.s.email, snap); }
    K.s.sinkronTerakhir = Date.now();
    if (berubah) { K.indeksData(); K.siarkan('data'); }
  };
  let sinkronJalan = null;
  K.sinkron = function (paksa) {
    if (!K.s.token || !K.siapServer()) return Promise.resolve();
    if (sinkronJalan) return sinkronJalan;
    sinkronJalan = K.api('batch', { aksi: [{ action: 'data.snapshot', payload: { ver: paksa ? '' : (K.s.snap && K.s.snap.ver) } }, { action: 'app.bootstrap' }] })
      .then(h => {
        if (!h[0].ok || !h[1].ok) throw new Error((h[0].error || h[1].error).message);
        K.terapkanData(h[1].data, h[0].data);
      })
      .catch(e => { if (e.code !== 'UNAUTHORIZED') console.warn('sinkron', e.message); })
      .finally(() => { sinkronJalan = null; });
    return sinkronJalan;
  };
  K.sinkronNanti = K.debounce(() => K.sinkron(), 400);
  K.segarkanBila = (detik) => { if (Date.now() - K.s.sinkronTerakhir > (detik || 30) * 1000) K.sinkron(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && K.s.token) K.segarkanBila(20); });

  /* ---------- indeks & peran ---------- */
  K.ix = { kasbon: {}, akun: {}, real: {}, coa: {}, proyek: {}, pt: {}, rap: {} };
  K.indeksData = function () {
    const b = K.s.boot || {}, s = K.s.snap || {};
    const ix = K.ix = { kasbon: {}, akun: {}, real: {}, coa: {}, proyek: {}, pt: {}, rap: {} };
    (b.coa || []).forEach(c => { ix.coa[c.kodeAkun] = c; });
    (b.proyek || []).forEach(p => { ix.proyek[p.kodeProyek] = p; });
    (b.perusahaan || []).forEach(p => { ix.pt[p.kode] = p; });
    (s.kasbon || []).forEach(k => { ix.kasbon[k.no] = k; });
    (s.akun || []).forEach(a => { (ix.akun[a[0]] = ix.akun[a[0]] || []).push({ kode: a[1], aju: a[2], setuju: a[3] }); });
    (s.real || []).forEach(a => { (ix.real[a[0]] = ix.real[a[0]] || {})[a[1]] = { total: a[2], nk: a[3], tolak: a[4] }; });
    (s.rap || []).forEach(r => { (ix.rap[r[0]] = ix.rap[r[0]] || {})[r[1]] = r[2]; });
  };
  K.saya = () => (K.s.boot && K.s.boot.pengguna) || { akses: [] };
  K.akses = () => K.saya().akses || [];
  K.isSuper = () => K.akses().some(a => a.peran === 'SUPER_ADMIN');
  K.punya = (peran, pt) => K.akses().some(a => a.peran === 'SUPER_ADMIN' || (a.peran === peran && (!pt || a.perusahaan === 'ALL' || a.perusahaan === pt)));
  K.punyaPersis = (peran, pt) => K.akses().some(a => a.peran === peran && (!pt || a.perusahaan === 'ALL' || a.perusahaan === pt));
  K.punyaSalah = (peranList, pt) => peranList.some(p => K.punya(p, pt));
  K.peranUtama = () => {
    const urut = ['SUPER_ADMIN', 'DIRUT', 'COST_CONTROL', 'KEUANGAN', 'KASIR', 'KABAG', 'ADMIN', 'PELAKSANA'];
    const ada = K.akses().map(a => a.peran);
    const p = urut.find(x => ada.indexOf(x) > -1);
    return p ? K.PERAN_NAMA[p] : '';
  };
  K.ptPelaksana = () => {
    if (K.isSuper()) return (K.s.boot.perusahaan || []).map(p => p.kode);
    const all = K.akses().some(a => a.peran === 'PELAKSANA' && a.perusahaan === 'ALL');
    return (K.s.boot.perusahaan || []).map(p => p.kode).filter(k => all || K.akses().some(a => a.peran === 'PELAKSANA' && a.perusahaan === k));
  };
  K.namaPt = kode => (K.ix.pt[kode] && K.ix.pt[kode].nama) || kode;
  K.namaAkun = kode => (K.ix.coa[kode] && K.ix.coa[kode].namaAkun) || kode;
  K.pengaturan = k => ((K.s.boot && K.s.boot.pengaturan) || {})[k];
  /** Kasbon terlihat setelah saringan perusahaan di bilah atas. */
  K.kasbonTerlihat = () => ((K.s.snap && K.s.snap.kasbon) || []).filter(k => !K.s.pt || k.pt === K.s.pt);

  /* ---------- turunan data ---------- */
  K.tahapPeran = { MENUNGGU_KABAG: 'KABAG', MENUNGGU_CC: 'COST_CONTROL', MENUNGGU_DIRUT: 'DIRUT', MENUNGGU_KEUANGAN: 'KEUANGAN', MENUNGGU_KASIR: 'KASIR' };
  K.lewatTempo = k => ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1 && k.tempo && k.tempo < K.hariIni();
  K.tindakanSaya = function () {
    const out = [];
    const email = K.s.email;
    ((K.s.snap && K.s.snap.kasbon) || []).forEach(k => {
      const milik = k.pem === email;
      const peran = K.tahapPeran[k.status];
      if (peran && peran !== 'KASIR' && K.punya(peran, k.pt) && (!milik || K.isSuper())) out.push({ k, jenis: 'setuju', judul: peran === 'KEUANGAN' ? 'Setujui & cairkan (Keuangan)' : 'Persetujuan ' + K.PERAN_NAMA[peran], batas: k.tgl, prio: 1 });
      if (k.lap && ['MENUNGGU_KABAG', 'MENUNGGU_CC', 'MENUNGGU_KEUANGAN'].indexOf(k.lap.st) > -1 && K.punya(K.tahapPeran[k.lap.st], k.pt) && (!milik || K.isSuper())) out.push({ k, jenis: 'laporan', judul: 'Periksa laporan realisasi (' + K.PERAN_NAMA[K.tahapPeran[k.lap.st]] + ')', prio: 1 });
      // v1.1: alur berakhir di Keuangan; Kasir tidak punya antrean di aplikasi (menandatangani tanda terima di kertas)
      if (['DISETUJUI', 'CAIR_SEBAGIAN'].indexOf(k.status) > -1 && K.punya('KEUANGAN', k.pt) && k.setuju - k.cair - k.pend > 0) out.push({ k, jenis: 'cair', judul: (k.cair ? 'Cairkan tahap berikutnya ' : 'Cairkan ') + K.rpS(k.setuju - k.cair - k.pend), prio: 2 });
      if (k.pend > 0 && K.punya('KEUANGAN', k.pt)) out.push({ k, jenis: 'serah', judul: 'Tuntaskan pencairan lama ' + K.rpS(k.pend), prio: 1 });
      if (k.lap && k.lap.st === 'MENUNGGU_KASIR' && K.punya('KEUANGAN', k.pt)) out.push({ k, jenis: 'selesai', judul: 'Selesaikan selisih lama ' + K.rpS(Math.abs(k.lap.netto)), prio: 1 });
      if (milik && k.status === 'REVISI') out.push({ k, jenis: 'revisi', judul: 'Perbaiki pengajuan yang dikembalikan', prio: 1 });
      if (milik && ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1) {
        const sisa = K.selisihHari(K.hariIni(), k.tempo || K.hariIni());
        out.push({ k, jenis: 'lapor', judul: sisa < 0 ? 'Laporan LEWAT tempo ' + (-sisa) + ' hari' : 'Kirim laporan realisasi', batas: k.tempo, prio: sisa < 3 ? 1 : 3 });
      }
      if (milik && k.lap && k.lap.st === 'REVISI') out.push({ k, jenis: 'lapor', judul: 'Perbaiki laporan realisasi', prio: 1 });
    });
    return out.filter(t => !K.s.pt || t.k.pt === K.s.pt).sort((a, b) => a.prio - b.prio || String(a.batas || '').localeCompare(String(b.batas || '')));
  };
  K.blokirSaya = function (kecualiNo) {
    const snap = K.s.snap || {};
    if (snap.kecualiSampai && snap.kecualiSampai >= K.hariIni()) return [];
    return (snap.kasbon || []).filter(k => k.pem === K.s.email && k.no !== kecualiNo && K.lewatTempo(k));
  };

  /* ---------- UI: toast, modal, laci, konfirmasi, PIN ---------- */
  K.toast = function (pesan, jenis, lama) {
    const wadah = document.getElementById('toasts');
    if (!wadah) return;
    const ikon = { ok: 'check_circle', bad: 'error', warn: 'warning' }[jenis] || 'info';
    const t = K.el('<div class="toast ' + (jenis || '') + '" role="status">' + K.ic(ikon) + '<span>' + K.esc(pesan) + '</span></div>');
    wadah.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, lama || (jenis === 'bad' ? 5200 : 2800));
  };
  K.galat = e => K.toast((e && e.message) || 'Terjadi kesalahan.', 'bad');

  /** Modal umum. opsi: { judul, sub, ikon, isi(html|el), tombol:[{teks, kelas, aksi(tutup, el) -> bool|Promise}], lebar:'wide'|'xl', laci:true, saatBuka(el) } */
  K.modal = function (o) {
    const lapis = K.el('<div class="layer' + (o.laci ? ' drawer-layer' : '') + '" role="dialog" aria-modal="true"></div>');
    const kotak = K.el('<div class="' + (o.laci ? 'drawer' : 'modal ' + (o.lebar || '')) + '"></div>');
    kotak.innerHTML = '<div class="modal-h">' + (o.ikon ? '<div class="ic">' + K.ic(o.ikon) + '</div>' : '') +
      '<div><h3>' + K.esc(o.judul || '') + '</h3>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' +
      '<button class="icon-btn x" data-x aria-label="Tutup">' + K.ic('close') + '</button></div><div class="modal-b"></div>' +
      (o.tombol && o.tombol.length ? '<div class="modal-f"></div>' : '');
    const isi = K.$('.modal-b', kotak);
    if (typeof o.isi === 'string') isi.innerHTML = o.isi; else if (o.isi) isi.appendChild(o.isi);
    lapis.appendChild(kotak);
    document.body.appendChild(lapis);
    document.body.style.overflow = 'hidden';
    let selesai;
    const janji = new Promise(r => { selesai = r; });
    const tutup = nilai => {
      lapis.remove(); document.removeEventListener('keydown', esc); selesai(nilai);
      if (!K.$('.layer')) {
        document.body.style.overflow = '';
        if (K._dataTertunda) { K._dataTertunda = false; setTimeout(() => { if (!K.$('.layer')) K.siarkan('data'); else K._dataTertunda = true; }, 0); }
      }
    };
    const esc = e => { if (e.key === 'Escape' && !o.wajib) tutup(null); };
    document.addEventListener('keydown', esc);
    K.$('[data-x]', kotak).onclick = () => tutup(null);
    lapis.addEventListener('mousedown', e => { if (e.target === lapis && !o.wajib) tutup(null); });
    (o.tombol || []).forEach(b => {
      const btn = K.el('<button class="btn ' + (b.kelas || '') + '" type="button">' + (b.ikon ? K.ic(b.ikon) : '') + K.esc(b.teks) + '</button>');
      btn.onclick = async () => {
        if (!b.aksi) return tutup(b.nilai === undefined ? null : b.nilai);
        btn.classList.add('busy');
        try { const r = await b.aksi(tutup, kotak); if (r !== false && r !== undefined) tutup(r); }
        catch (e) { K.galat(e); }
        finally { btn.classList.remove('busy'); }
      };
      K.$('.modal-f', kotak).appendChild(btn);
    });
    if (o.saatBuka) o.saatBuka(kotak, tutup);
    setTimeout(() => { const f = K.$('input:not([type=hidden]):not([readonly]), select, textarea', isi); if (f && !o.tanpaFokus && window.innerWidth > 767 && !kotak.contains(document.activeElement)) f.focus(); }, 60);
    return janji;
  };
  K.konfirmasi = (judul, pesan, teks, kelas) => K.modal({ judul, ikon: 'help', isi: '<p style="margin:0">' + pesan + '</p>', tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: false }, { teks: teks || 'Ya, lanjutkan', kelas: kelas || '', nilai: true }] }).then(v => !!v);

  /** Minta PIN 6 digit. Mengembalikan PIN atau null. jalan(pin) dipanggil di dalam modal; galat PIN ditampilkan tanpa menutup. */
  /** Pasang perilaku 6 kotak PIN: maju otomatis, hapus mundur, tempel 6 angka. saatPenuh dipanggil bila 6 digit terisi. */
  function kotakPin(akar, saatPenuh) {
    const ins = K.$$('.pin input', akar);
    ins.forEach((inp, i) => {
      inp.addEventListener('focus', () => { if (inp.value) inp.select(); });
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every(x => x.value)) saatPenuh(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
      inp.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length) { e.preventDefault(); t.split('').forEach((c, j) => { if (ins[j]) ins[j].value = c; }); if (t.length === 6) saatPenuh(); } });
    });
    return {
      nilai: () => ins.map(i => i.value).join(''),
      kosongkan: () => { ins.forEach(i => { i.value = ''; }); setTimeout(() => ins[0].focus(), 30); }
    };
  }
  const htmlKotakPin = () => '<div class="pin">' + [0, 1, 2, 3, 4, 5].map(i => '<input inputmode="numeric" autocomplete="off" aria-label="Digit PIN ' + (i + 1) + '">').join('') + '</div>';
  /** PIN lemah (sama dengan aturan server): kembar atau berurutan. */
  K.pinLemah = pin => /^(\d)\1{5}$/.test(pin) || '01234567890'.indexOf(pin) > -1 || '09876543210'.indexOf(pin) > -1;

  /**
   * Alur atur/ganti PIN tanda tangan, dipandu langkah demi langkah dengan 6 kotak.
   * Pertama kali: PIN baru → ulangi. Ganti: PIN lama (atau kata sandi bila lupa) → PIN baru → ulangi.
   * Mengembalikan true bila PIN tersimpan.
   */
  K.aturPinAlur = function (pengantar) {
    const ada = !!K.saya().punyaPin;
    let langkah = ada ? 'lama' : 'baru', pinLama = '', sandi = '', pinBaru = '', pakaiSandi = false, kp = null, kirim = false;
    const JUDUL = { lama: 'Masukkan PIN lama', baru: 'Buat PIN baru', ulang: 'Ulangi PIN baru' };
    const urut = ada ? ['lama', 'baru', 'ulang'] : ['baru', 'ulang'];
    return K.modal({
      judul: ada ? 'Ganti PIN tanda tangan' : 'Buat PIN tanda tangan', ikon: 'pin', tanpaFokus: true,
      isi: '<div class="stack" style="gap:14px" data-pinalur></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, { teks: 'Lanjut', ikon: 'arrow_forward', aksi: (tutup, el) => proses(el) }],
      saatBuka: el => gambar(el)
    });
    function gambar(el, galat) {
      const w = K.$('[data-pinalur]', el);
      const no = urut.indexOf(langkah) + 1;
      w.innerHTML = (pengantar && langkah === urut[0] ? '<div class="note">' + K.ic('info') + '<div>' + K.esc(pengantar) + '</div></div>' : '') +
        '<div class="c"><div class="tiny muted bold">LANGKAH ' + no + ' DARI ' + urut.length + '</div><div style="font-size:18px;font-weight:800;margin-top:2px">' + (langkah === 'lama' && pakaiSandi ? 'Masukkan kata sandi akun' : JUDUL[langkah]) + '</div></div>' +
        (langkah === 'lama' && pakaiSandi
          ? '<div class="field"><input id="pa-sandi" type="password" autocomplete="current-password" placeholder="Kata sandi untuk masuk aplikasi"></div>'
          : htmlKotakPin()) +
        '<div class="err c" data-err style="color:var(--coral-ink);font-weight:600;min-height:20px">' + K.esc(galat || '') + '</div>' +
        (langkah === 'baru' ? '<p class="small muted c" style="margin:0">6 angka yang mudah Anda ingat. Hindari angka kembar atau berurutan seperti 111111 atau 123456.</p>' : '') +
        (langkah === 'ulang' ? '<p class="small muted c" style="margin:0">Ketik lagi PIN yang sama untuk memastikan tidak salah ketik.</p>' : '') +
        (langkah === 'lama' ? '<button class="link-btn c" type="button" data-ganti-cara style="display:block;margin:0 auto">' + (pakaiSandi ? 'Pakai PIN lama saja' : 'Lupa PIN lama? Pakai kata sandi akun') + '</button>' : '');
      const btn = K.$('.modal-f .btn:last-child', el);
      btn.innerHTML = (langkah === 'ulang' ? K.ic('check') + 'Simpan PIN' : K.ic('arrow_forward') + 'Lanjut');
      kp = null;
      const tekan = () => btn.click(); // lewat tombol supaya jendela tertutup otomatis setelah PIN tersimpan
      if (K.$('.pin', w)) { kp = kotakPin(w, tekan); setTimeout(() => { if (!w.contains(document.activeElement)) K.$('.pin input', w).focus(); }, 60); }
      else { const sb = K.$('#pa-sandi', w); setTimeout(() => sb.focus(), 60); sb.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tekan(); } }); }
      const gc = K.$('[data-ganti-cara]', w);
      if (gc) gc.addEventListener('click', () => { pakaiSandi = !pakaiSandi; gambar(el); });
    }
    async function proses(el) {
      if (kirim) return false;
      const err = t => { K.$('[data-err]', el).textContent = t; if (kp) kp.kosongkan(); return false; };
      if (langkah === 'lama') {
        if (pakaiSandi) { sandi = (K.$('#pa-sandi', el).value || ''); if (!sandi) return err('Isi kata sandi akun.'); pinLama = ''; }
        else { pinLama = kp.nilai(); if (!/^\d{6}$/.test(pinLama)) return err('Isi 6 angka PIN lama.'); sandi = ''; }
        langkah = 'baru'; gambar(el); return false;
      }
      if (langkah === 'baru') {
        const v = kp.nilai();
        if (!/^\d{6}$/.test(v)) return err('Isi 6 angka.');
        if (K.pinLemah(v)) return err('PIN terlalu mudah ditebak. Pilih kombinasi lain.');
        pinBaru = v; langkah = 'ulang'; gambar(el); return false;
      }
      const v = kp.nilai();
      if (!/^\d{6}$/.test(v)) return err('Isi 6 angka.');
      if (v !== pinBaru) { langkah = 'baru'; pinBaru = ''; gambar(el, 'PIN kedua tidak sama dengan yang pertama. Silakan buat ulang.'); return false; }
      kirim = true;
      const btn = K.$('.modal-f .btn:last-child', el);
      try {
        await K.sibuk(btn, () => K.api('auth.aturPin', Object.assign({ pin: pinBaru }, pinLama ? { pinLama } : {}, sandi ? { sandi } : {}), { tulis: true }));
      } catch (e) {
        kirim = false;
        if (['PIN_SALAH', 'TERKUNCI', 'SANDI_SALAH', 'PIN_LAMA'].indexOf(e.code) > -1) { langkah = 'lama'; pinBaru = ''; gambar(el, e.message); return false; }
        if (e.code === 'PIN_LEMAH') { langkah = 'baru'; pinBaru = ''; gambar(el, e.message); return false; }
        langkah = 'ulang'; gambar(el, e.message); return false;
      }
      K.s.boot.pengguna = Object.assign({}, K.s.boot.pengguna, { punyaPin: true });
      K.idb.set('kv', 'boot:' + K.s.email, K.s.boot);
      K.toast(ada ? 'PIN tanda tangan sudah diganti.' : 'PIN tanda tangan tersimpan. Anda siap menandatangani.', 'ok');
      return true;
    }
  };

  K.mintaPin = async function (judul, keterangan, jalan) {
    if (!K.saya().punyaPin) {
      const dibuat = await K.aturPinAlur('Sebelum menandatangani, buat PIN tanda tangan Anda dulu. Cukup sekali.');
      if (!dibuat) return null;
    }
    const isi = '<p class="muted" style="margin:0">' + (keterangan || 'Masukkan PIN 6 digit untuk membubuhkan tanda tangan QR.') + '</p>' + htmlKotakPin() +
      '<div class="err c" data-err style="color:var(--coral-ink);font-weight:600;min-height:20px"></div>';
    let kp = null;
    return K.modal({
      judul: judul || 'Tanda tangan QR', ikon: 'verified_user', isi, tanpaFokus: true,
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Tanda tangani', ikon: 'draw', aksi: async (tutup, el) => {
          const pin = kp.nilai();
          if (!/^\d{6}$/.test(pin)) { K.$('[data-err]', el).textContent = 'Isi 6 digit PIN.'; return false; }
          if (!jalan) return pin;
          try { return (await jalan(pin)) || true; }
          catch (e) {
            if (['PIN_SALAH', 'TERKUNCI', 'PIN_BELUM'].indexOf(e.code) > -1) { K.$('[data-err]', el).textContent = e.message; kp.kosongkan(); return false; }
            throw e;
          }
        }
      }],
      saatBuka: el => {
        kp = kotakPin(el, () => K.$('.modal-f .btn:last-child', el).click());
        setTimeout(() => { if (!K.$('.pin', el).contains(document.activeElement)) K.$('.pin input', el).focus(); }, 80);
      }
    });
  };

  /** Tombol sibuk saat menjalankan janji. */
  K.sibuk = async (btn, fn) => { if (btn) btn.classList.add('busy'); try { return await fn(); } finally { if (btn) btn.classList.remove('busy'); } };

  /* ---------- foto: kompres 1600 px, ambil berkas berbayang cache ---------- */
  K.kompresFoto = function (file, maks, mutu) {
    maks = maks || 1600; mutu = mutu || 0.72;
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Berkas bukan gambar.'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth, h = img.naturalHeight;
        const skala = Math.min(1, maks / Math.max(w, h));
        w = Math.round(w * skala); h = Math.round(h * skala);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const dataUrl = c.toDataURL('image/jpeg', mutu);
        res({ data: dataUrl.split(',')[1], mime: 'image/jpeg', w, h, ukuran: Math.round(dataUrl.length * 0.75), pratinjau: dataUrl });
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Gambar tidak bisa dibaca.')); };
      img.src = url;
    });
  };
  const berkasJalan = {};
  /** URL data untuk berkas Drive (cache IndexedDB → server). kecil=true memakai thumbnail. */
  K.berkas = function (id, kecil) {
    if (!id) return Promise.resolve('');
    const kunci = id + (kecil ? ':k' : '');
    if (berkasJalan[kunci]) return berkasJalan[kunci];
    berkasJalan[kunci] = K.idb.get('img', kunci).then(v => v || (kecil ? K.idb.get('img', id) : null)).then(v => v || K.api('berkas.ambil', { id, kecil: !!kecil }).then(r => { const u = 'data:' + r.mime + ';base64,' + r.data; K.idb.set('img', kunci, u); return u; }))
      .catch(e => { delete berkasJalan[kunci]; throw e; });
    return berkasJalan[kunci];
  };
  /* Thumbnail daftar: hanya yang terlihat di layar, dikumpulkan lalu diambil 10 sekaligus. */
  let antreGb = [], tGb = null;
  const pasangGb = (img, u) => { img.src = u; img.classList.add('ok'); };
  async function ambilAntreGb() {
    const kumpul = antreGb; antreGb = []; tGb = null;
    const perlu = {};
    for (const it of kumpul) {
      const u = await K.idb.get('img', it.id + ':k') || await K.idb.get('img', it.id);
      if (u) pasangGb(it.img, u); else (perlu[it.id] = perlu[it.id] || []).push(it.img);
    }
    const ids = Object.keys(perlu);
    for (let i = 0; i < ids.length; i += 10) {
      const pot = ids.slice(i, i + 10);
      try {
        const r = await K.api('berkas.ambilBanyak', { ids: pot, kecil: true });
        pot.forEach(id => {
          const b = r[id];
          if (!b) { perlu[id].forEach(img => { img.alt = 'gagal dimuat'; }); return; }
          const u = 'data:' + b.mime + ';base64,' + b.data;
          K.idb.set('img', id + ':k', u);
          perlu[id].forEach(img => pasangGb(img, u));
        });
      } catch (e) { pot.forEach(id => perlu[id].forEach(img => { img.alt = 'gagal dimuat'; img.setAttribute('data-berkas', id); })); }
    }
  }
  const pengamat = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      pengamat.unobserve(e.target);
      antreGb.push({ id: e.target.getAttribute('data-id-berkas'), img: e.target });
      if (!tGb) tGb = setTimeout(ambilAntreGb, 40);
    });
  }, { rootMargin: '240px' }) : null;
  /** Isi semua <img data-berkas="id"> di dalam akar (lazy, thumbnail). */
  K.isiGambar = function (akar) {
    K.$$('img[data-berkas]', akar).forEach(img => {
      const id = img.getAttribute('data-berkas');
      img.removeAttribute('data-berkas');
      img.setAttribute('data-id-berkas', id);
      if (pengamat) pengamat.observe(img);
      else K.berkas(id, true).then(u => pasangGb(img, u)).catch(() => { img.alt = 'gagal dimuat'; });
    });
  };
  K.lihatFoto = function (src, judul) {
    return K.modal({ judul: judul || 'Bukti', lebar: 'wide', isi: '<img src="' + K.esc(src) + '" alt="" style="width:100%;border-radius:14px;background:#f4f2f8">' });
  };
  /** Buka berkas ukuran penuh. */
  K.lihatBerkas = function (id, judul) {
    const isi = K.el('<div class="c"><div class="sk" style="height:320px;border-radius:14px"></div></div>');
    K.modal({ judul: judul || 'Bukti', lebar: 'wide', isi });
    K.berkas(id, false).then(u => { isi.innerHTML = '<img src="' + K.esc(u) + '" alt="" style="width:100%;border-radius:14px;background:#f4f2f8">'; })
      .catch(e => { isi.innerHTML = '<p class="muted">' + K.esc(e.message) + '</p>'; });
  };

  /* ---------- outbox: entri pengeluaran saat tidak ada sinyal ---------- */
  K.outbox = { jumlah: 0 };
  K.antreOutbox = async function (aksi, payload, label) {
    payload._reqId = payload._reqId || K.uid();
    await K.idb.set('outbox', payload._reqId, { aksi, payload, label, waktu: Date.now(), email: K.s.email });
    await K.hitungOutbox();
  };
  K.hitungOutbox = async () => { const semua = await K.idb.all('outbox'); K.outbox.jumlah = semua.filter(x => x.v.email === K.s.email).length; K.siarkan('outbox', K.outbox.jumlah); return semua; };
  let outboxJalan = false;
  K.kirimOutbox = async function () {
    if (outboxJalan || !K.s.token || !navigator.onLine) return;
    outboxJalan = true;
    try {
      const semua = (await K.hitungOutbox()).filter(x => x.v.email === K.s.email);
      let terkirim = 0;
      for (const it of semua) {
        try { await K.api(it.v.aksi, it.v.payload, { tulis: true }); await K.idb.del('outbox', it.k); terkirim++; }
        catch (e) {
          if (e.code === 'JARINGAN' || e.code === 'TIMEOUT') break;
          await K.idb.del('outbox', it.k);
          K.toast('Entri "' + (it.v.label || '') + '" ditolak server: ' + e.message, 'bad', 8000);
        }
      }
      if (terkirim) { K.toast(terkirim + ' entri offline terkirim.', 'ok'); K.sinkron(true); }
    } finally { outboxJalan = false; await K.hitungOutbox(); }
  };

  /* ---------- router ---------- */
  const rute = [];
  K.rute = (pola, fn, opsi) => rute.push({ pola: pola.split('/').filter(Boolean), fn, opsi: opsi || {} });
  K.urlKasbon = no => '#/kasbon/' + encodeURIComponent(no);
  K.saatIni = { path: '', params: {}, rute: null };
  /** Penjaga untuk janji yang selesai belakangan: true bila pengguna masih di halaman yang sama. */
  K.penjaga = () => { const p = K.saatIni.path, r = K.saatIni.rute; return () => K.saatIni.path === p && K.saatIni.rute === r; };
  K.cocokRute = function (hash) {
    const bag = hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
    for (const r of rute) {
      if (r.pola.length !== bag.length) continue;
      const params = {};
      let ok = true;
      for (let i = 0; i < r.pola.length; i++) {
        if (r.pola[i][0] === ':') params[r.pola[i].slice(1)] = bag[i];
        else if (r.pola[i] !== bag[i]) { ok = false; break; }
      }
      if (ok) return { r, params };
    }
    return null;
  };
  K.query = () => { const q = location.hash.split('?')[1] || ''; const o = {}; q.split('&').filter(Boolean).forEach(p => { const [k, v] = p.split('='); o[decodeURIComponent(k)] = decodeURIComponent(v || ''); }); return o; };
  K.ke = h => { if (location.hash === h) K.tampilkan(); else location.hash = h; };
  K.tampilkan = function () {
    const h = location.hash || '#/';
    const m = K.cocokRute(h) || K.cocokRute('#/tidak-ada');
    if (!m) return;
    K.saatIni = { path: h, params: m.params, rute: m.r };
    K.siarkan('rute', K.saatIni);
  };
  window.addEventListener('hashchange', () => K.tampilkan());
})();
