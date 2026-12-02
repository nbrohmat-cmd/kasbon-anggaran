/* =========================================================================
   KASBON ANGGARAN PROYEK — shell.js
   Kerangka aplikasi (sidebar, bilah atas, navigasi bawah HP), halaman masuk, dashboard, ilustrasi & grafik SVG.
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;

  /* ---------- ilustrasi clay (SVG ringan, tanpa berkas gambar) ---------- */
  K.ART = {
    logo: '<svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E80F5"/><stop offset="1" stop-color="#5B4BD8"/></linearGradient></defs><path d="M27 9.5c-2-1.6-4.6-2.5-7.4-2.5-5.6 0-9.6 3-9.6 7.4 0 4.2 3.2 5.9 8.4 7l2.6.6c3 .7 4.3 1.6 4.3 3.2 0 2-2.2 3.4-5.4 3.4-3 0-5.5-1.2-7.4-3.2L9 29.8C11.4 32.3 15 34 19.6 34c6.2 0 10.4-3.1 10.4-7.8 0-4-2.7-5.9-8.2-7.1l-2.7-.6c-3-.7-4.1-1.5-4.1-3 0-1.8 1.9-3 4.6-3 2.3 0 4.3.8 5.9 2.2z" fill="url(#lg1)"/></svg>',
    hero: '<svg viewBox="0 0 300 220" aria-hidden="true"><defs><linearGradient id="hc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#EDE9FE"/></linearGradient><linearGradient id="hv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C90F8"/><stop offset="1" stop-color="#5B4BD8"/></linearGradient><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD978"/><stop offset="1" stop-color="#F5B83D"/></linearGradient><filter id="hs" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#5B4BD8" flood-opacity=".18"/></filter></defs><ellipse cx="150" cy="200" rx="110" ry="12" fill="#5B4BD8" opacity=".08"/><g filter="url(#hs)"><rect x="70" y="30" width="130" height="160" rx="20" fill="url(#hc)"/><rect x="108" y="18" width="54" height="24" rx="12" fill="url(#hv)"/><rect x="92" y="66" width="86" height="10" rx="5" fill="#DCD6FF"/><rect x="92" y="88" width="64" height="10" rx="5" fill="#EDE9FE"/><rect x="92" y="110" width="76" height="10" rx="5" fill="#DCD6FF"/><rect x="92" y="138" width="40" height="30" rx="8" fill="#DCF5E6"/><path d="M101 153l6 6 12-13" stroke="#2FBF83" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><g filter="url(#hs)"><ellipse cx="226" cy="168" rx="34" ry="11" fill="#E2A52B"/><rect x="192" y="150" width="68" height="18" fill="#E2A52B"/><ellipse cx="226" cy="150" rx="34" ry="11" fill="url(#hg)"/><ellipse cx="236" cy="134" rx="30" ry="10" fill="#E2A52B"/><rect x="206" y="118" width="60" height="16" fill="#E2A52B"/><ellipse cx="236" cy="118" rx="30" ry="10" fill="url(#hg)"/><text x="236" y="122" text-anchor="middle" font-size="13" font-weight="800" fill="#B45309" font-family="Plus Jakarta Sans,sans-serif">Rp</text></g><g filter="url(#hs)"><rect x="30" y="120" width="10" height="70" rx="5" fill="#B8B0F0"/><path d="M35 120c0-22 18-34 34-34" stroke="#B8B0F0" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="58" y="78" width="30" height="16" rx="8" fill="url(#hv)"/><ellipse cx="73" cy="99" rx="14" ry="5" fill="#FFF1C7"/></g><circle cx="262" cy="52" r="6" fill="#F5B83D"/><path d="M262 40v24M250 52h24" stroke="#F5B83D" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle cx="44" cy="40" r="4" fill="#F472B6"/></svg>',
    kosong: '<svg viewBox="0 0 160 120" aria-hidden="true"><ellipse cx="80" cy="108" rx="54" ry="7" fill="#5B4BD8" opacity=".08"/><rect x="40" y="26" width="80" height="74" rx="16" fill="#EDE9FE"/><rect x="52" y="40" width="56" height="8" rx="4" fill="#DCD6FF"/><rect x="52" y="56" width="40" height="8" rx="4" fill="#fff"/><rect x="52" y="72" width="48" height="8" rx="4" fill="#DCD6FF"/><circle cx="118" cy="30" r="14" fill="#FFF1C7"/><path d="M118 23v8M118 36v1" stroke="#B45309" stroke-width="3.5" stroke-linecap="round"/></svg>',
    helm: '<svg viewBox="0 0 260 200" aria-hidden="true"><defs><linearGradient id="lh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD978"/><stop offset="1" stop-color="#F5B83D"/></linearGradient><linearGradient id="lb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B6D3FF"/><stop offset="1" stop-color="#7FB0F8"/></linearGradient></defs><ellipse cx="130" cy="184" rx="100" ry="10" fill="#5B4BD8" opacity=".08"/><rect x="30" y="96" width="150" height="80" rx="14" fill="url(#lb)" transform="rotate(-6 105 136)"/><path d="M52 120h96M52 136h70M52 152h84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75" transform="rotate(-6 105 136)"/><path d="M100 96c0-34 26-58 60-58s60 24 60 58z" fill="url(#lh)"/><rect x="88" y="92" width="144" height="18" rx="9" fill="#E2A52B"/><rect x="150" y="30" width="20" height="40" rx="10" fill="#FFE29A"/><circle cx="214" cy="150" r="22" fill="#2FBF83"/><path d="M204 150l7 7 13-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  K.kosong = (judul, teks, tombol) => '<div class="empty"><div class="art">' + K.ART.kosong + '</div><b>' + esc(judul) + '</b><div>' + esc(teks || '') + '</div>' + (tombol || '') + '</div>';

  /* ---------- grafik SVG ---------- */
  /** Batang berkelompok. data: [{label, sub, nilai:[a,b,c], tanda}], seri:[{nama,warna}] */
  K.grafikBatang = function (data, seri, opsi) {
    opsi = opsi || {};
    const hp = window.innerWidth < 768;
    const W = hp ? 360 : (opsi.lebar || 640), H = hp ? 230 : (opsi.tinggi || 260), pl = hp ? 40 : 54, pb = 46, pt = 22, pr = 6;
    const maks = Math.max(1, ...data.map(d => Math.max(...d.nilai)));
    const skala = Math.pow(10, Math.floor(Math.log10(maks)));
    const atas = Math.ceil(maks / skala) * skala;
    const gw = (W - pl - pr) / Math.max(1, data.length);
    const bw = Math.min(26, (gw - 18) / seri.length);
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label || 'Grafik') + '">';
    for (let i = 0; i <= 4; i++) {
      const y = pt + (H - pt - pb) * i / 4;
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#EEEAF6" stroke-dasharray="' + (i === 4 ? '0' : '3 4') + '"/>';
      s += '<text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#8C8AA3">' + esc(K.rpS(atas * (4 - i) / 4).replace('Rp ', '')) + '</text>';
    }
    data.forEach((d, gi) => {
      const x0 = pl + gi * gw + (gw - bw * seri.length - 4 * (seri.length - 1)) / 2;
      d.nilai.forEach((v, si) => {
        const h = (H - pt - pb) * (v / atas);
        const x = x0 + si * (bw + 4), y = H - pb - h;
        const warna = (d.warna && d.warna[si]) || seri[si].warna;
        s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(0, h) + '" rx="' + Math.min(8, bw / 2) + '" fill="' + warna + '"><title>' + esc(seri[si].nama + ' ' + d.label + ': ' + K.rp(v)) + '</title></rect>';
      });
      const cx = pl + gi * gw + gw / 2;
      if (d.tanda) {
        s += '<rect x="' + (cx - 30) + '" y="2" width="60" height="18" rx="9" fill="#FFE1EC"/><text x="' + cx + '" y="15" text-anchor="middle" font-size="10.5" font-weight="800" fill="#BE123C">' + esc(d.tanda) + '</text>';
      }
      s += '<text x="' + cx + '" y="' + (H - pb + 18) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + (d.tanda ? '#BE123C' : '#1E1B4B') + '">' + esc(d.label) + '</text>';
      if (d.sub) s += '<text x="' + cx + '" y="' + (H - pb + 33) + '" text-anchor="middle" font-size="10.5" fill="#8C8AA3">' + esc(d.sub) + '</text>';
    });
    return s + '</svg>';
  };
  /** Donat. data: [{nama, nilai, warna}] */
  K.grafikDonat = function (data, tengahAtas, tengah, tengahBawah) {
    const total = data.reduce((s, d) => s + d.nilai, 0) || 1;
    const r = 62, c = 2 * Math.PI * r;
    let off = 0;
    let s = '<svg viewBox="0 0 170 170" width="170" height="170" role="img" aria-label="Komposisi biaya">';
    s += '<circle cx="85" cy="85" r="' + r + '" fill="none" stroke="#F1EDF8" stroke-width="22"/>';
    data.forEach(d => {
      const pj = c * d.nilai / total;
      if (pj <= 0) return;
      s += '<circle cx="85" cy="85" r="' + r + '" fill="none" stroke="' + d.warna + '" stroke-width="22" stroke-dasharray="' + Math.max(0, pj - 2) + ' ' + (c - pj + 2) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 85 85)" stroke-linecap="butt"><title>' + esc(d.nama + ': ' + K.rp(d.nilai)) + '</title></circle>';
      off += pj;
    });
    s += '<text x="85" y="70" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6B6F85" letter-spacing=".06em">' + esc(tengahAtas || '') + '</text>';
    s += '<text x="85" y="92" text-anchor="middle" font-size="19" font-weight="800" fill="#1E1B4B">' + esc(tengah || '') + '</text>';
    s += '<text x="85" y="108" text-anchor="middle" font-size="10" font-weight="700" fill="#5B4BD8">' + esc(tengahBawah || '') + '</text>';
    return s + '</svg>';
  };
  K.WARNA_KEL = ['#7C6EF2', '#F5B83D', '#F05A86', '#2FBF83', '#4F8CF7', '#F472B6', '#8E7CF0', '#14B8A6'];
  K.NAMA_KEL = { '5100.000': 'Material & Upah', '6200.000': 'Sarana', '6300.000': 'Operasional', '6400.000': 'Perbaikan', '6500.000': 'Gaji & Upah', '6600.000': 'Jaminan', '6700.000': 'Lain-lain' };

  /* ---------- pasang aplikasi (PWA) ---------- */
  K.terpasang = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  K.diIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  K.diHP = () => K.diIOS() || /android/i.test(navigator.userAgent);
  /** Peramban dalam aplikasi lain (WhatsApp, Instagram, Facebook, WebView) tidak bisa memasang PWA. */
  K.diDalamAplikasi = () => /; wv\)|FBAN|FBAV|Instagram|Line\/|WhatsApp/i.test(navigator.userAgent);
  K.pasangApp = async function () {
    const pr = K.s.pasangPrompt;
    if (pr) {
      K.s.pasangPrompt = null;
      try { pr.prompt(); const c = await pr.userChoice; if (c && c.outcome === 'accepted') K.toast('Aplikasi sedang dipasang di perangkat Anda.', 'ok'); } catch (e) { /* abaikan */ }
      K.siarkan('pasang');
      return;
    }
    const langkah = K.diDalamAplikasi()
      ? '<div class="note warn">' + ic('open_in_browser') + '<div><b>Buka di Chrome atau Safari dulu</b>Halaman ini terbuka di dalam aplikasi lain (mis. WhatsApp), yang tidak bisa memasang aplikasi. Ketuk menu ' + ic('more_vert') + ' lalu pilih <b style="display:inline">Buka di Chrome</b> (iPhone: <b style="display:inline">Buka di Safari</b>), kemudian ulangi.</div></div>'
      : K.diIOS()
        ? '<ol style="margin:0;padding-left:20px;display:grid;gap:8px"><li>Pastikan halaman ini dibuka di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> ' + ic('ios_share') + ' di bilah bawah.</li><li>Gulir lalu pilih <b>Tambahkan ke Layar Utama</b> ' + ic('add_to_home_screen') + '.</li><li>Ketuk <b>Tambah</b>. Ikon Kasbon muncul di layar utama.</li></ol>'
        : K.diHP()
          ? '<ol style="margin:0;padding-left:20px;display:grid;gap:8px"><li>Ketuk menu ' + ic('more_vert') + ' di kanan atas Chrome.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li><li>Ketuk <b>Instal</b>. Ikon Kasbon muncul di layar utama dan terbuka layar penuh.</li></ol>'
          : '<ol style="margin:0;padding-left:20px;display:grid;gap:8px"><li>Di Chrome atau Edge, klik ikon ' + ic('install_desktop') + ' di ujung kanan kolom alamat.</li><li>Bila tidak ada: menu ' + ic('more_vert') + ' → <b>Transmisikan, simpan, dan bagikan</b> → <b>Instal halaman sebagai aplikasi</b>.</li><li>Klik <b>Instal</b>.</li></ol>';
    K.modal({ judul: 'Pasang di layar utama', ikon: 'install_mobile', sub: 'Buka lebih cepat, layar penuh, dan tetap bisa mencatat nota tanpa sinyal.', isi: langkah, tombol: [{ teks: 'Mengerti', nilai: true }] });
  };
  /** Banner ajakan pasang (HP) di dashboard; bisa ditutup 14 hari. */
  K.bannerPasang = function () {
    if (K.terpasang() || !K.diHP()) return '';
    const tutup = K.ls.get('pasang-tutup', '');
    if (tutup && tutup > K.hariIni()) return '';
    return '<section class="banner pasang-hp only-m" id="banner-pasang"><div class="art">' + ic('install_mobile') + '</div><div class="txt"><b>Pasang Kasbon di HP</b><p>Buka dari layar utama, layar penuh, dan nota tetap tersimpan walau tanpa sinyal.</p></div>' +
      '<div class="row nowrap" style="width:100%"><button class="btn" type="button" data-pasang style="flex:1;justify-content:center">' + ic('download') + 'Pasang Aplikasi</button><button class="btn ghost" type="button" data-pasang-tutup aria-label="Tutup">' + ic('close') + '</button></div></section>';
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-pasang]')) { e.preventDefault(); K.pasangApp(); }
    if (e.target.closest('[data-pasang-tutup]')) { K.ls.set('pasang-tutup', K.tambahHari(K.hariIni(), 14)); const b = K.$('#banner-pasang'); if (b) b.remove(); }
  });

  /* ---------- navigasi ---------- */
  const pantau = () => K.punyaSalah(['KABAG', 'COST_CONTROL', 'DIRUT', 'KEUANGAN', 'KASIR']);
  const bolehKasbon = () => pantau() || K.akses().some(a => a.peran === 'PELAKSANA');
  K.bolehRap = () => K.punyaSalah(['KABAG', 'COST_CONTROL', 'DIRUT', 'KEUANGAN']);
  K.NAV = [
    { h: '#/', ic: 'dashboard', t: 'Dashboard', ok: () => true },
    { h: '#/kasbon', ic: 'payments', t: 'Pengajuan Kasbon', ok: bolehKasbon },
    { h: '#/persetujuan', ic: 'fact_check', t: 'Persetujuan', ok: () => K.punyaSalah(['KABAG', 'COST_CONTROL', 'DIRUT', 'KEUANGAN']), badge: () => K.tindakanSaya().filter(t => t.jenis === 'setuju' || t.jenis === 'laporan').length },
    { h: '#/pencairan', ic: 'currency_exchange', t: 'Pencairan', ok: () => K.punyaSalah(['KEUANGAN', 'KASIR']), badge: () => K.tindakanSaya().filter(t => ['cair', 'serah', 'selesai'].indexOf(t.jenis) > -1).length },
    { h: '#/realisasi', ic: 'receipt_long', t: 'Laporan Realisasi', ok: bolehKasbon },
    { h: '#/saldo', ic: 'account_balance_wallet', t: 'Saldo Kasbon', ok: pantau },
    { h: '#/evaluasi', ic: 'monitoring', t: 'Evaluasi Anggaran', ok: () => K.bolehRap() },
    { h: '#/laporan', ic: 'summarize', t: 'Laporan', ok: bolehKasbon },
    { h: '#/master', ic: 'dataset', t: 'Master Data', ok: () => K.punya('ADMIN') },
    { h: '#/pengaturan', ic: 'settings', t: 'Pengaturan', ok: () => K.isSuper() }
  ];

  let shellDibangun = false;
  K.bangunShell = function () {
    const app = document.getElementById('app');
    if (shellDibangun && K.$('.shell', app)) return;
    const saya = K.saya();
    app.innerHTML =
      '<div class="shell">' +
      '<aside class="side" aria-label="Menu utama"><div class="brand"><div class="logo">' + K.ART.logo + '</div><div><b>Kasbon<br>Anggaran</b><small>' + esc((K.CFG.NAMA_GRUP || 'PT. Sarana Group').toUpperCase()) + '</small></div></div>' +
      '<div class="hai"><span><i></i>Hai, ' + esc(String(saya.nama || '').split(' ')[0]) + '!</span><span class="role">' + esc(K.peranUtama()) + '</span></div>' +
      '<nav class="nav" id="nav"></nav><div id="side-card"></div></aside>' +
      '<div class="main"><header class="top"><label class="pt-pick" title="Saring perusahaan">' + ic('apartment') + '<select id="pt-pick" aria-label="Pilih perusahaan"></select></label>' +
      '<form class="search" id="cari" role="search">' + ic('search') + '<input id="cari-q" placeholder="Cari no. kasbon, proyek, pemohon…" autocomplete="off"></form><div class="sp"></div>' +
      '<span id="net-ind"></span><button class="icon-btn" type="button" id="btn-pasang" data-pasang title="Pasang aplikasi" aria-label="Pasang aplikasi" hidden>' + ic('install_desktop') + '</button><a class="icon-btn" href="#/tindakan" title="Tindakan saya" aria-label="Tindakan saya">' + ic('notifications') + '<span class="dot" id="bell-n" hidden></span></a>' +
      '<button class="me" id="me-btn" type="button"><span class="avatar">' + esc(K.inisial(saya.nama)) + '</span><div><b>' + esc(saya.nama || '') + '</b><small>' + esc(saya.jabatan || K.peranUtama()) + '</small></div></button></header>' +
      '<header class="mtop" id="mtop"></header><main id="view" tabindex="-1"></main></div></div>' +
      '<nav class="bnav" id="bnav" aria-label="Navigasi bawah"></nav>';
    shellDibangun = true;
    K.$('#cari', app).addEventListener('submit', e => { e.preventDefault(); const q = K.$('#cari-q').value.trim(); K.ke('#/kasbon?q=' + encodeURIComponent(q)); });
    K.$('#pt-pick', app).addEventListener('change', e => { K.s.pt = e.target.value; K.ls.set('pt', K.s.pt); K.siarkan('data'); });
    K.$('#me-btn', app).addEventListener('click', () => K.ke('#/profil'));
    K.perbaruiShell();
  };

  K.perbaruiShell = function () {
    if (!K.$('.shell')) return;
    const h = '#/' + (location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0] || '');
    const items = K.NAV.filter(n => n.ok());
    K.$('#nav').innerHTML = items.map(n => {
      const b = n.badge ? n.badge() : 0;
      return '<a href="' + n.h + '" class="' + (n.h === h ? 'on' : '') + '" title="' + esc(n.t) + '">' + ic(n.ic) + '<span class="lbl">' + esc(n.t) + '</span>' + (b ? '<span class="badge">' + b + '</span>' : '') + '</a>';
    }).join('');
    const pts = (K.s.boot && K.s.boot.perusahaan) || [];
    const sel = K.$('#pt-pick');
    const isi = '<option value="">Semua Perusahaan</option>' + pts.map(p => '<option value="' + esc(p.kode) + '"' + (K.s.pt === p.kode ? ' selected' : '') + '>' + esc(p.kode + ' · ' + p.nama) + '</option>').join('');
    if (sel.innerHTML !== isi) sel.innerHTML = isi;
    if (K.s.pt && !pts.some(p => p.kode === K.s.pt)) { K.s.pt = ''; sel.value = ''; }
    const tind = K.tindakanSaya();
    const bell = K.$('#bell-n'); bell.hidden = !tind.length; bell.textContent = tind.length > 9 ? '9+' : tind.length;
    // kartu samping: laporan jatuh tempo milik saya
    const lapor = tind.filter(t => t.jenis === 'lapor');
    const telat = lapor.filter(t => K.lewatTempo(t.k)).length;
    K.$('#side-card').innerHTML = lapor.length ? '<div class="side-card"><b>' + ic('schedule', '') + '<span>Laporan ' + (telat ? 'Lewat Tempo' : 'Jatuh Tempo') + '</span></b><p>' + lapor.length + ' laporan realisasi perlu dikirim' + (telat ? ', ' + telat + ' sudah lewat tempo' : '') + '.</p><a class="btn sm" href="#/realisasi">' + ic('send') + '<span class="lbl">Lapor Sekarang</span></a></div>' : '';
    const bp = K.$('#btn-pasang'); if (bp) bp.hidden = !K.s.pasangPrompt || K.terpasang();
    K.$('#net-ind').innerHTML = !K.s.online ? '<span class="net off">' + ic('cloud_off') + 'Offline</span>' : K.outbox.jumlah ? '<span class="net">' + ic('cloud_upload') + K.outbox.jumlah + ' antre</span>' : '';
    // navigasi bawah HP
    const pelaksana = K.akses().some(a => a.peran === 'PELAKSANA') || K.isSuper();
    const aktifCair = ((K.s.snap && K.s.snap.kasbon) || []).filter(k => k.pem === K.s.email && ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1);
    const fabH = pelaksana ? (aktifCair.length === 1 ? '#/catat/' + encodeURIComponent(aktifCair[0].no) : '#/kasbon/baru') : '#/tindakan';
    const fabIc = pelaksana ? (aktifCair.length === 1 ? 'photo_camera' : 'add') : 'task_alt';
    const bb = [
      { h: '#/', ic: 'home', t: 'Beranda' },
      { h: '#/kasbon', ic: 'description', t: 'Kasbon' },
      { h: fabH, ic: fabIc, t: pelaksana ? (aktifCair.length === 1 ? 'Catat' : 'Ajukan') : 'Tindakan', fab: true },
      { h: pantau() ? '#/persetujuan' : '#/realisasi', ic: pantau() ? 'fact_check' : 'receipt_long', t: pantau() ? 'Proses' : 'Laporan', badge: pantau() ? tind.filter(t => t.prio === 1).length : lapor.length },
      { h: '#/profil', ic: 'person', t: 'Profil' }
    ];
    K.$('#bnav').innerHTML = bb.map(n => n.fab ? '<a href="' + n.h + '" class="fab" aria-label="' + esc(n.t) + '"><span class="f">' + ic(n.ic) + '</span><span>' + esc(n.t) + '</span></a>'
      : '<a href="' + n.h + '" class="' + (n.h === h ? 'on' : '') + '">' + ic(n.ic) + '<span>' + esc(n.t) + '</span>' + (n.badge ? '<span class="badge">' + n.badge + '</span>' : '') + '</a>').join('');
  };

  /** Tampilkan halaman di #view. o: { judul, html, kembali, init(el) } */
  K.pasang = function (o) {
    K.bangunShell();
    // elemen #view baru setiap kali: pendengar kejadian halaman sebelumnya ikut terbuang (tidak menumpuk)
    const lama = K.$('#view');
    const view = lama.cloneNode(false);
    view.innerHTML = o.html;
    lama.replaceWith(view);
    document.title = (o.judul ? o.judul + ' · ' : '') + 'Kasbon Anggaran';
    const saya = K.saya();
    K.$('#mtop').innerHTML = o.kembali
      ? '<a class="back" href="' + esc(o.kembali) + '" aria-label="Kembali">' + ic('arrow_back') + '</a><div class="t"><small>' + esc(o.supra || 'KASBON ANGGARAN') + '</small><b>' + esc(o.judul || '') + '</b></div><a class="avatar" href="#/profil" aria-label="Profil">' + esc(K.inisial(saya.nama)) + '</a>'
      : '<div class="logo">' + K.ART.logo.replace('url(#lg1)', '#fff') + '</div><div class="t"><small>' + esc((K.CFG.NAMA_GRUP || 'SARANA GROUP').toUpperCase()) + ' · KASBON</small><b>' + esc(o.judulM || saya.nama || o.judul || '') + '</b></div><a class="icon-btn" href="#/tindakan" aria-label="Tindakan">' + ic('notifications') + '</a><a class="avatar" href="#/profil" aria-label="Profil">' + esc(K.inisial(saya.nama)) + '</a>';
    K.perbaruiShell();
    if (o.init) o.init(view);
    K.isiGambar(view);
    if (!o.tetapGulir && !K._ulang) window.scrollTo(0, 0);
  };

  /* ---------- halaman masuk ---------- */
  K.rute('masuk', function () {
    shellDibangun = false;
    const app = document.getElementById('app');
    app.innerHTML = '<div class="login"><div class="art-side"><div class="art" style="width:100%;max-width:340px">' + K.ART.helm + '</div><h2>Kasbon rapi, anggaran terkendali</h2><p>Ajukan kasbon per akun COA dengan kalkulator, setujui berjenjang dengan TTD QR, dan pertanggungjawabkan setiap nota langsung dari lapangan.</p></div>' +
      '<div class="form-side"><form class="form-card card" id="f-masuk" autocomplete="on"><div class="row"><div class="logo" style="width:52px;height:52px;border-radius:16px;background:var(--violet-50);display:grid;place-items:center">' + K.ART.logo + '</div><div><div class="small bold" style="color:var(--violet-deep);letter-spacing:.06em">' + esc((K.CFG.NAMA_GRUP || 'PT. Sarana Group').toUpperCase()) + '</div><h1>Masuk</h1></div></div>' +
      (K.siapServer() ? '' : '<div class="note bad">' + ic('error') + '<div><b>Alamat server belum diisi</b>Buka js/config.js lalu isi GAS_URL dengan URL /exec dari Apps Script.</div></div>') +
      '<div class="field"><label for="m-email">Email</label><input id="m-email" type="email" autocomplete="username" required placeholder="nama@perusahaan.co.id" value="' + esc(K.s.email || '') + '"></div>' +
      '<div class="field"><label for="m-sandi">Kata sandi</label><input id="m-sandi" type="password" autocomplete="current-password" required minlength="8"></div>' +
      '<div class="err" id="m-err" role="alert" style="color:var(--coral-ink);font-weight:600;font-size:13px"></div>' +
      '<button class="btn block lg" id="m-btn" type="submit">' + ic('login') + 'Masuk</button>' + (K.terpasang() ? '' : '<button class="btn ghost block" type="button" data-pasang>' + ic('install_mobile') + 'Pasang aplikasi di HP / laptop</button>') + '<p class="small muted c" style="margin:0">Lupa kata sandi? Hubungi Admin untuk reset.</p></form></div></div>';
    document.title = 'Masuk · Kasbon Anggaran';
    K.$('#f-masuk').addEventListener('submit', async e => {
      e.preventDefault();
      const email = K.$('#m-email').value.trim().toLowerCase(), sandi = K.$('#m-sandi').value;
      K.$('#m-err').textContent = '';
      await K.sibuk(K.$('#m-btn'), async () => {
        try {
          const r = await K.api('auth.login', { email, sandi }, { retry: 1 });
          K.simpanSesi(r.token, email);
          K.terapkanData(r.bootstrap, r.snapshot);
          K.indeksData();
          shellDibangun = false;
          K.ke('#/');
          K.hitungOutbox().then(() => K.kirimOutbox());
        } catch (er) { K.$('#m-err').textContent = er.message; }
      });
    });
  }, { publik: true });

  /* ---------- dashboard ---------- */
  function ringkasKpi(daftar) {
    const berjalan = daftar.filter(k => ['DISETUJUI', 'CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN', 'PENYELESAIAN'].indexOf(k.status) > -1);
    const menunggu = daftar.filter(k => /^MENUNGGU_/.test(k.status));
    const belumTransfer = daftar.filter(k => ['DISETUJUI', 'CAIR_SEBAGIAN'].indexOf(k.status) > -1);
    const belumLapor = daftar.filter(k => ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1);
    return {
      berjalan: berjalan.reduce((s, k) => s + k.setuju, 0), nBerjalan: berjalan.length,
      menunggu: menunggu.length,
      belumTransfer: belumTransfer.reduce((s, k) => s + Math.max(0, k.setuju - k.cair), 0), nTransfer: belumTransfer.length,
      belumLapor: belumLapor.reduce((s, k) => s + k.cair, 0), nLapor: belumLapor.length, telat: belumLapor.filter(K.lewatTempo).length
    };
  }
  K.ringkasKpi = ringkasKpi;

  /** Realisasi per kelompok untuk sekumpulan kasbon. */
  function realPerKel(daftar) {
    const out = {};
    daftar.forEach(k => {
      const r = K.ix.real[k.no] || {};
      Object.keys(r).forEach(kode => { const g = K.kelompok(kode); out[g] = (out[g] || 0) + r[kode].total - (k.lap && k.lap.terima !== null && k.lap.terima !== undefined ? r[kode].tolak : 0); });
    });
    return out;
  }
  K.realPerKel = realPerKel;

  K.kartuKasbon = function (k) {
    const tile = { DRAF: 'lilac', REVISI: 'butter', DITOLAK: 'rose', DISETUJUI: 'sky', CAIR_SEBAGIAN: 'lilac', CAIR_PENUH: 'mint', DILAPORKAN: 'sky', PENYELESAIAN: 'butter', SELESAI: 'mint' }[k.status] || 'butter';
    const ikon = { DRAF: 'edit_note', REVISI: 'undo', DITOLAK: 'block', DISETUJUI: 'task_alt', CAIR_SEBAGIAN: 'hourglass_top', CAIR_PENUH: 'payments', DILAPORKAN: 'mark_email_read', PENYELESAIAN: 'sync_alt', SELESAI: 'verified' }[k.status] || 'pending_actions';
    return '<a class="li" href="' + K.urlKasbon(k.no) + '" data-pf="' + esc(k.no) + '"><span class="tile ' + tile + '">' + ic(ikon) + '</span><span class="t"><b>' + esc(k.no) + '</b><small>' + esc(k.pek) + ' · ' + esc(k.nmPem || k.pem) + '</small></span><span class="r"><span class="amt">' + K.rp(k.setuju || k.aju) + '</span><br>' + K.chip(k.status) + '</span></a>';
  };
  K.kartuTindakan = function (t, i) {
    const warna = ['rose', 'butter', 'lilac', 'mint', 'sky'][i % 5];
    const h = t.jenis === 'lapor' ? '#/realisasi/' + encodeURIComponent(t.k.no) : K.urlKasbon(t.k.no);
    return '<a class="li" href="' + h + '"><span class="numbub tile ' + warna + '">' + (i + 1) + '</span><span class="t"><b>' + esc(t.k.no) + '</b><small>' + esc(t.judul) + '</small>' + (t.batas ? '<small style="color:var(--coral-ink);font-weight:700">Batas: ' + esc(K.tgl(t.batas)) + '</small>' : '') + '</span>' + ic('chevron_right') + '</a>';
  };

  K.rute('', function () {
    const daftar = K.kasbonTerlihat();
    const kpi = ringkasKpi(daftar);
    const saya = K.saya();
    const pelaksana = K.akses().some(a => a.peran === 'PELAKSANA');
    const blok = K.blokirSaya();
    const tind = K.tindakanSaya();
    const milik = daftar.filter(k => k.pem === K.s.email);
    const aktif = milik.filter(k => ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1).sort((a, b) => (a.tempo || '').localeCompare(b.tempo || ''))[0];
    const adminSaja = !daftar.length && K.punya('ADMIN') && !pelaksana && !K.bolehRap();

    // hero
    let hero;
    if (blok.length) {
      hero = '<section class="hero warn"><div><span class="info"><i style="background:var(--coral)"></i>PENGAJUAN BARU DITAHAN</span><h1>Laporkan dulu kasbon sebelumnya</h1><p>' + esc(blok.map(k => k.no).join(', ')) + ' sudah lewat jatuh tempo laporan. Kirim laporan realisasinya agar bisa mengajukan kasbon baru.</p><div class="row"><a class="btn" href="#/realisasi/' + encodeURIComponent(blok[0].no) + '">' + ic('receipt_long') + 'Buat laporan</a></div></div><div class="hero-art">' + K.ART.hero + '</div></section>';
    } else if (pelaksana || K.isSuper()) {
      hero = '<section class="hero"><div><span class="info"><i></i>PERIODE ANGGARAN ' + esc(K.bulan(K.bulanIni()).toUpperCase()) + ' AKTIF</span><h1>Ajukan kasbon dengan rapi</h1><p>Hitung kebutuhan per akun COA dengan kalkulator, kirim, lalu pantau jenjang persetujuannya secara transparan.</p><div class="row"><a class="btn lg" href="#/kasbon/baru">' + ic('add_circle') + 'Ajukan Kasbon Baru</a>' + (aktif ? '<a class="btn ghost lg" href="#/catat/' + encodeURIComponent(aktif.no) + '">' + ic('photo_camera') + 'Catat Nota</a>' : '<button class="btn ghost lg" type="button" data-coa>' + ic('account_tree') + 'Panduan COA</button>') + '</div></div><div class="hero-art">' + K.ART.hero + '</div></section>';
    } else if (adminSaja) {
      hero = '<section class="hero"><div><span class="info"><i></i>ADMIN DATA MASTER</span><h1>Kelola data master grup</h1><p>Tambahkan pengguna, perusahaan, proyek, akun COA, dan RAP agar tim lapangan bisa mulai mengajukan kasbon.</p><div class="row"><a class="btn lg" href="#/master">' + ic('dataset') + 'Buka Master Data</a></div></div><div class="hero-art">' + K.ART.hero + '</div></section>';
    } else {
      const n = tind.filter(t => t.prio === 1).length;
      hero = '<section class="hero"><div><span class="info"><i></i>' + esc(K.peranUtama().toUpperCase()) + '</span><h1>' + (n ? n + ' dokumen menunggu Anda' : 'Semua dokumen sudah diproses') + '</h1><p>' + (n ? 'Periksa, koreksi bila perlu, lalu tanda tangani dengan PIN. Setiap keputusan tersegel QR.' : 'Pantau saldo, umur kasbon, dan deviasi anggaran per akun dari menu di samping.') + '</p><div class="row">' + (n ? '<a class="btn lg" href="#/tindakan">' + ic('task_alt') + 'Proses Sekarang</a>' : '') + (K.bolehRap() ? '<a class="btn ghost lg" href="#/evaluasi">' + ic('monitoring') + 'Evaluasi Anggaran</a>' : '') + '</div></div><div class="hero-art">' + K.ART.hero + '</div></section>';
    }

    // kartu dana di tangan (HP, pelaksana)
    let dana = '';
    if (aktif) {
      const tercatat = aktif.tercatat || 0, pct = aktif.cair ? Math.min(100, Math.round(tercatat / aktif.cair * 100)) : 0;
      const sisaHari = K.selisihHari(K.hariIni(), aktif.tempo);
      dana = '<section class="dana only-m"><div class="lbl"><span>' + ic('account_balance_wallet') + ' SISA DANA DI TANGAN</span><span class="tag">' + esc(aktif.no.split('/').slice(-2).join('/')) + '</span></div><div class="val"><small>Rp</small>' + K.rp(aktif.cair - tercatat, false) + '</div>' +
        '<div class="inner"><div><span>Tercatat keluar (' + pct + '%)</span><b>' + K.rp(tercatat) + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div><div><span>Total dicairkan</span><b>' + K.rp(aktif.cair) + '</b></div><div><span>Laporan</span><b>' + (sisaHari < 0 ? 'Lewat ' + (-sisaHari) + ' hari' : sisaHari + ' hari lagi') + '</b></div></div>' +
        '<div class="acts"><a class="btn" href="#/catat/' + encodeURIComponent(aktif.no) + '">' + ic('photo_camera') + 'Catat Nota</a><a class="btn ghost" href="#/kasbon/baru">' + ic('add_circle') + 'Minta Kasbon</a></div></section>';
    }

    const kpiHtml = '<section class="grid g4 keep2">' +
      '<button class="kpi sky" data-h="#/kasbon?tab=berjalan"><span class="ic">' + ic('payments', 'fill') + '</span><span class="tag">' + kpi.nBerjalan + ' aktif</span><div class="lbl">Kasbon Berjalan</div><div class="val">' + K.rp(kpi.berjalan) + '</div><div class="sub">Disetujui dan belum selesai</div></button>' +
      '<button class="kpi rose" data-h="#/persetujuan"><span class="ic">' + ic('approval', 'fill') + '</span>' + (tind.filter(t => t.jenis === 'setuju').length ? '<span class="tag">Segera</span>' : '') + '<div class="lbl">Menunggu Persetujuan</div><div class="val">' + kpi.menunggu + ' <small style="font-size:15px">dokumen</small></div><div class="sub">' + tind.filter(t => t.jenis === 'setuju').length + ' menunggu tanda tangan Anda</div></button>' +
      '<button class="kpi butter" data-h="#/pencairan"><span class="ic">' + ic('account_balance', 'fill') + '</span>' + (kpi.nTransfer ? '<span class="tag">Antrean Keuangan</span>' : '') + '<div class="lbl">Sisa Belum Dicairkan</div><div class="val">' + K.rp(kpi.belumTransfer) + '</div><div class="sub">' + kpi.nTransfer + ' kasbon menunggu pencairan</div></button>' +
      '<button class="kpi mint" data-h="#/realisasi"><span class="ic">' + ic('receipt_long', 'fill') + '</span><span class="tag">' + (kpi.telat ? kpi.telat + ' lewat tempo' : 'Realisasi') + '</span><div class="lbl">Sisa Belum Dilaporkan</div><div class="val">' + K.rp(kpi.belumLapor) + '</div><div class="sub" style="' + (kpi.telat ? 'color:var(--coral-ink);font-weight:700' : '') + '">' + kpi.nLapor + ' kasbon perlu laporan</div></button></section>';

    // grafik realisasi vs anggaran
    const proyekRap = Object.keys(K.ix.rap).filter(p => !K.s.pt || (K.ix.proyek[p] && K.ix.proyek[p].kodePerusahaan === K.s.pt));
    const pilihProyek = K.ls.get('dash-prj', '') && proyekRap.indexOf(K.ls.get('dash-prj', '')) > -1 ? K.ls.get('dash-prj', '') : (proyekRap[0] || '');
    const grafik = buatGrafikDash(daftar, pilihProyek, proyekRap);
    const realKel = realPerKel(daftar);
    const totReal = Object.values(realKel).reduce((s, v) => s + v, 0);
    const donatData = Object.keys(realKel).sort(K.bandingKode).map((g, i) => ({ nama: g.slice(0, 4) + ' ' + (K.NAMA_KEL[g] || ''), nilai: realKel[g], warna: K.WARNA_KEL[i % K.WARNA_KEL.length] }));
    const donat = '<div class="card"><div class="card-h"><div><h3>Komposisi Biaya</h3><p>Distribusi realisasi belanja per kelompok akun</p></div><a class="link-btn" href="#/laporan">Lihat semua</a></div>' +
      (totReal ? '<div class="donut-wrap">' + K.grafikDonat(donatData, 'TOTAL REALISASI', K.rpS(totReal), daftar.length + ' kasbon') + '<div class="leg-list">' + donatData.map(d => '<div><i style="width:10px;height:10px;border-radius:50%;background:' + d.warna + ';display:inline-block"></i><span>' + esc(d.nama) + '</span><b>' + Math.round(d.nilai / totReal * 100) + '%</b></div>').join('') + '</div></div>'
        : K.kosong('Belum ada realisasi', 'Komposisi muncul setelah pengeluaran dicatat.')) + '</div>';

    const terbaru = daftar.slice().sort((a, b) => (b.ubah || '').localeCompare(a.ubah || '')).slice(0, 5);
    const listTerbaru = '<div class="card"><div class="card-h"><div><h3>Kasbon Terbaru</h3><p>Pengajuan terkini yang diproses sistem</p></div><a class="link-btn" href="#/kasbon">Lihat semua</a></div><div class="list">' +
      (terbaru.length ? terbaru.map(K.kartuKasbon).join('') : K.kosong('Belum ada kasbon', pelaksana ? 'Ajukan kasbon pertama Anda.' : 'Kasbon tim akan tampil di sini.', pelaksana ? '<a class="btn sm" style="margin-top:12px" href="#/kasbon/baru">' + ic('add') + 'Ajukan Kasbon</a>' : '')) + '</div></div>';
    const listTind = '<div class="card"><div class="card-h"><div><h3>Tindakan Saya ' + (tind.length ? '<span class="chip c-telat" style="vertical-align:3px">' + tind.length + '</span>' : '') + '</h3><p>Dokumen yang menunggu Anda</p></div><a class="link-btn" href="#/tindakan">Proses semua</a></div><div class="list">' +
      (tind.length ? tind.slice(0, 5).map(K.kartuTindakan).join('') : K.kosong('Tidak ada tindakan', 'Semua beres untuk saat ini.')) + '</div></div>';

    // banner evaluasi / lapangan
    let banner = '';
    if (K.bolehRap() && proyekRap.length) {
      const over = hitungAkunLewatRap(daftar);
      banner = '<section class="banner"><div class="art">' + ic('insights') + '</div><div class="txt"><span class="chip c-sebagian">EVALUASI RAP</span> <b>' + (over.length ? over.length + ' akun melewati RAP' : 'Semua akun masih di bawah RAP') + '</b><p>' + (over.length ? 'Di antaranya ' + esc(over.slice(0, 2).map(o => o.kode + ' (' + o.prj + ')').join(', ')) + '. Periksa deviasi sebelum menyetujui kasbon berikutnya.' : 'Pemakaian anggaran terkendali di semua proyek yang terlihat.') + '</p></div><a class="btn" href="#/evaluasi">Lihat Evaluasi ' + ic('arrow_forward') + '</a></section>';
    } else if (pelaksana) {
      banner = '<section class="banner"><div class="art">' + ic('offline_bolt') + '</div><div class="txt"><b>Mode siap lapangan</b><p>Foto nota otomatis dikompres 1600 px. Tanpa sinyal pun entri tetap tersimpan di HP dan terkirim saat online.</p></div>' + (aktif ? '<a class="btn" href="#/catat/' + encodeURIComponent(aktif.no) + '">' + ic('photo_camera') + 'Catat Nota</a>' : '') + '</section>';
    }

    K.pasang({
      judul: 'Dashboard', judulM: saya.nama,
      html: K.bannerPasang() + (blok.length ? '' : dana) + (aktif && !blok.length ? hero.replace('<section class="hero"', '<section class="hero only-d"') : hero) + (aktif && !blok.length ? aksiCepat(aktif) : '') + kpiHtml + '<section class="grid g-main">' + grafik + donat + '</section><section class="grid g-main">' + listTerbaru + listTind + '</section>' + banner,
      init: el => {
        K.on(el, 'click', '[data-h]', (e, t) => K.ke(t.getAttribute('data-h')));
        K.on(el, 'change', '#dash-prj', (e, t) => { K.ls.set('dash-prj', t.value); K.tampilkan(); });
        K.on(el, 'click', '[data-coa]', () => K.panduanCoa());
      }
    });
  }, { hidup: true });

  /** Aksi cepat lapangan (HP) untuk kasbon yang dananya sedang dipegang. */
  function aksiCepat(k) {
    const n = encodeURIComponent(k.no);
    const item = (h, warna, ikon, t, s) => '<a class="li" href="' + h + '"><span class="tile ' + warna + '">' + ic(ikon) + '</span><span class="t"><b>' + esc(t) + '</b><small>' + esc(s) + '</small></span>' + ic('chevron_right') + '</a>';
    return '<section class="card only-m"><div class="card-h"><div><h3>Aksi Cepat Lapangan</h3><p>' + esc(k.no) + '</p></div></div><div class="list">' +
      item('#/catat/' + n, 'rose', 'photo_camera', 'Ambil Foto Nota Belanja', 'Kompres otomatis 1600 px, tetap tersimpan tanpa sinyal') +
      item('#/catat/' + n + '?nk=1', 'butter', 'edit_document', 'Buat Nota Kontan Pengganti', 'Untuk warung / penjual tanpa nota (maks ' + K.rpS(K.pengaturan('NK_MAKS_PER_ENTRI')) + ')') +
      item(K.urlKasbon(k.no), 'sky', 'account_tree', 'Lihat Sisa per Akun', 'Disetujui vs tercatat per akun COA') +
      item('#/realisasi/' + n, 'mint', 'receipt_long', 'Susun Laporan Realisasi', 'Jatuh tempo ' + K.tgl(k.tempo)) + '</div></section>';
  }

  function hitungAkunLewatRap(daftar) {
    const pakai = {};
    daftar.forEach(k => {
      if (k.jenis !== 'PROYEK') return;
      const r = K.ix.real[k.no] || {};
      Object.keys(r).forEach(kode => { const key = k.prj + '|' + kode; pakai[key] = (pakai[key] || 0) + r[kode].total; });
    });
    return Object.keys(pakai).map(key => { const [prj, kode] = key.split('|'); const rap = (K.ix.rap[prj] || {})[kode] || 0; return { prj, kode, real: pakai[key], rap }; })
      .filter(x => x.real > x.rap).sort((a, b) => (b.real - b.rap) - (a.real - a.rap));
  }
  K.hitungAkunLewatRap = hitungAkunLewatRap;

  function buatGrafikDash(daftar, prj, proyekRap) {
    let data = [], seri, judul, sub, kontrol = '';
    if (K.bolehRap() && prj) {
      const rap = K.ix.rap[prj] || {};
      const kas = daftar.filter(k => k.prj === prj && ['DISETUJUI', 'CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN', 'PENYELESAIAN', 'SELESAI'].indexOf(k.status) > -1);
      const kel = {};
      Object.keys(rap).forEach(kode => { const g = K.kelompok(kode); kel[g] = kel[g] || [0, 0, 0]; kel[g][0] += rap[kode]; });
      kas.forEach(k => {
        (K.ix.akun[k.no] || []).forEach(a => { const g = K.kelompok(a.kode); kel[g] = kel[g] || [0, 0, 0]; kel[g][1] += a.setuju; });
        const r = K.ix.real[k.no] || {};
        Object.keys(r).forEach(kode => { const g = K.kelompok(kode); kel[g] = kel[g] || [0, 0, 0]; kel[g][2] += r[kode].total; });
      });
      data = Object.keys(kel).sort(K.bandingKode).map(g => {
        const v = kel[g]; const over = v[0] && v[2] > v[0];
        return { label: g.slice(0, 4), sub: K.NAMA_KEL[g] || '', nilai: v, tanda: over ? 'Over ' + Math.round(v[2] / v[0] * 100) + '%' : '', warna: over ? [null, null, '#F05A86'] : null };
      });
      seri = [{ nama: 'Plafon RAP', warna: '#E4DEFF' }, { nama: 'Kasbon Disetujui', warna: '#4F8CF7' }, { nama: 'Realisasi', warna: '#2FBF83' }];
      judul = 'Realisasi vs Anggaran (RAP)'; sub = 'Pantauan batas plafon per kelompok akun COA';
      kontrol = '<select id="dash-prj" class="inp" style="width:auto;min-height:38px;border-radius:999px;font-weight:700">' + proyekRap.map(p => '<option value="' + esc(p) + '"' + (p === prj ? ' selected' : '') + '>' + esc(p + ' · ' + ((K.ix.proyek[p] || {}).namaProyek || '')) + '</option>').join('') + '</select>';
    } else {
      const kel = {};
      daftar.filter(k => k.pem === K.s.email || !K.akses().some(a => a.peran === 'PELAKSANA')).forEach(k => {
        if (['DISETUJUI', 'CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN', 'PENYELESAIAN', 'SELESAI'].indexOf(k.status) === -1) return;
        (K.ix.akun[k.no] || []).forEach(a => { const g = K.kelompok(a.kode); kel[g] = kel[g] || [0, 0]; kel[g][0] += a.setuju; });
        const r = K.ix.real[k.no] || {};
        Object.keys(r).forEach(kode => { const g = K.kelompok(kode); kel[g] = kel[g] || [0, 0]; kel[g][1] += r[kode].total; });
      });
      data = Object.keys(kel).sort(K.bandingKode).map(g => ({ label: g.slice(0, 4), sub: K.NAMA_KEL[g] || '', nilai: kel[g], tanda: kel[g][1] > kel[g][0] && kel[g][0] ? 'Over' : '' }));
      seri = [{ nama: 'Disetujui', warna: '#4F8CF7' }, { nama: 'Realisasi', warna: '#2FBF83' }];
      judul = 'Disetujui vs Realisasi'; sub = 'Per kelompok akun dari kasbon Anda';
    }
    return '<div class="card"><div class="card-h"><div><h3>' + judul + '</h3><p>' + sub + '</p></div>' + kontrol + '</div>' +
      (data.length ? K.grafikBatang(data, seri, { label: judul }) + '<div class="legend" style="margin-top:10px">' + seri.map(s => '<span><i style="background:' + s.warna + '"></i>' + esc(s.nama) + '</span>').join('') + '<span><i style="background:#F05A86"></i>Deviasi / Over</span></div>'
        : K.kosong('Belum ada data', 'Grafik tampil setelah ada kasbon yang disetujui.')) + '</div>';
  }

  /* ---------- tindakan saya ---------- */
  K.rute('tindakan', function () {
    const tind = K.tindakanSaya();
    K.pasang({
      judul: 'Tindakan Saya', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Tindakan</div><h1>Tindakan Saya</h1><p>Semua dokumen yang menunggu keputusan atau tindak lanjut Anda.</p></div></div>' +
        '<div class="card"><div class="list">' + (tind.length ? tind.map(K.kartuTindakan).join('') : K.kosong('Tidak ada tindakan', 'Semua beres untuk saat ini.')) + '</div></div>'
    });
  }, { hidup: true });

  /* ---------- panduan COA ---------- */
  K.panduanCoa = function () {
    const coa = (K.s.boot.coa || []);
    K.modal({
      judul: 'Panduan Akun COA', sub: 'Daftar akun yang bisa dipakai di pengajuan kasbon', ikon: 'account_tree', lebar: 'wide',
      isi: '<div class="tbl-wrap"><table class="tbl"><tbody>' + coa.map(c => c.level === 'Judul' ? '<tr class="grp"><td colspan="2">' + esc(c.kodeAkun + ' · ' + c.namaAkun) + '</td></tr>' : '<tr><td><span class="code-badge">' + esc(c.kodeAkun) + '</span></td><td>' + esc(c.namaAkun) + (c.faktural ? ' <span class="chip c-tolak">Wajib faktur</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
    });
  };

  /* ---------- 404 ---------- */
  K.rute('tidak-ada', function () {
    K.pasang({ judul: 'Tidak ditemukan', kembali: '#/', html: '<div class="card">' + K.kosong('Halaman tidak ditemukan', 'Periksa kembali tautan Anda.', '<a class="btn sm" style="margin-top:12px" href="#/">Ke Dashboard</a>') + '</div>' });
  });
})();
