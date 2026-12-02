/* =========================================================================
   KASBON ANGGARAN PROYEK — main.js
   Boot: tampilkan dari data lokal seketika (IndexedDB), sinkron di belakang, render ulang halaman "hidup"
   saat data berubah, service worker PWA, tombol pasang, penyegaran berkala saat tab aktif.
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  let siap = false, perluMuatUlang = false;

  function layarMuat(pesan, galat) {
    const app = document.getElementById('app');
    app.innerHTML = '<div class="boot"><div class="boot-logo">' + (K.ART ? K.ART.logo : '') + '</div><b>Kasbon Anggaran</b><span class="muted small">' + K.esc(pesan || 'Menyiapkan data…') + '</span>' +
      (galat ? '<div class="row" style="justify-content:center"><button class="btn" type="button" id="coba">' + K.ic('refresh') + 'Coba lagi</button><button class="btn ghost" type="button" id="keluar">Keluar</button></div>' : '<div class="boot-bar"><i></i></div>') + '</div>';
    if (galat) {
      K.$('#coba').onclick = () => location.reload();
      K.$('#keluar').onclick = () => K.keluarLokal();
    }
  }

  /* ---------- render rute ---------- */
  K.dengar('rute', m => {
    if (perluMuatUlang) { location.reload(); return; }
    const r = m.rute, publik = !!r.opsi.publik;
    if (!K.s.token && !publik) { location.replace('#/masuk'); return; }
    if (K.s.token && r.pola[0] === 'masuk') { location.replace('#/'); return; }
    if (!publik && !siap) return; // boot akan memanggil tampilkan setelah data siap
    try { r.fn(m.params); }
    catch (e) {
      console.error(e);
      K.pasang({ judul: 'Galat', kembali: '#/', html: '<div class="card">' + K.kosong('Halaman gagal ditampilkan', e.message, '<a class="btn sm" style="margin-top:12px" href="#/">Ke Dashboard</a>') + '</div>' });
    }
  });

  /* ---------- data berubah: halaman hidup digambar ulang tanpa menggulir ---------- */
  K.dengar('data', () => {
    if (!siap || !K.saatIni.rute) return;
    if (K.saatIni.rute.opsi.hidup && !document.querySelector('.layer')) {
      K._ulang = true;
      try { K.saatIni.rute.fn(K.saatIni.params); } catch (e) { console.error(e); }
      finally { K._ulang = false; }
    } else {
      // jendela (modal) sedang terbuka: gambar ulang ditunda sampai jendela terakhir ditutup
      if (K.saatIni.rute.opsi.hidup) K._dataTertunda = true;
      K.perbaruiShell();
    }
  });
  K.dengar('online', () => { K.perbaruiShell(); if (K.s.online) K.toast('Kembali online.', 'ok'); });
  K.dengar('outbox', () => K.perbaruiShell());

  /* ---------- boot ---------- */
  async function boot() {
    if (!K.s.token) { siap = true; K.tampilkan(); return; }
    layarMuat('Memuat data…');
    const lokal = await K.muatLokal().catch(() => false);
    if (lokal) {
      K.indeksData();
      siap = true;
      K.tampilkan();
      K.sinkron();
    } else {
      await K.sinkron(true);
      if (!K.s.token) return; // sesi kedaluwarsa → sudah diarahkan ke halaman masuk
      if (!K.s.boot || !K.s.snap) { layarMuat(navigator.onLine ? 'Server tidak menjawab. Periksa koneksi lalu coba lagi.' : 'Tidak ada sinyal dan belum ada data tersimpan di perangkat ini.', true); return; }
      siap = true;
      K.tampilkan();
    }
    K.hitungOutbox().then(() => K.kirimOutbox());
  }
  // setelah masuk dari halaman login, data sudah diterapkan: tandai siap
  K.dengar('data', () => { if (!siap && K.s.boot && K.s.snap) siap = true; });
  const asliTerapkan = K.terapkanData;
  K.terapkanData = function (b, s) { const r = asliTerapkan(b, s); if (K.s.boot && K.s.snap) siap = true; return r; };

  /* ---------- penyegaran berkala saat tab aktif (hemat kuota: hanya cek versi) ---------- */
  setInterval(() => { if (siap && K.s.token && document.visibilityState === 'visible' && navigator.onLine) K.segarkanBila(90); }, 30000);

  /* ---------- PWA ---------- */
  // tawaran pasang bawaan Chrome ditahan, diganti tombol/banner "Pasang Aplikasi" milik aplikasi (lihat K.pasangApp)
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); K.s.pasangPrompt = e; K.siarkan('pasang'); });
  window.addEventListener('appinstalled', () => { K.s.pasangPrompt = null; const b = K.$('#banner-pasang'); if (b) b.remove(); K.toast('Kasbon sudah terpasang di layar utama.', 'ok'); K.siarkan('pasang'); });
  K.dengar('pasang', () => K.perbaruiShell());
  {
    if ('serviceWorker' in navigator && window.isSecureContext && !/[?&]nosw\b/.test(location.search)) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
          setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
        }).catch(e => console.warn('SW', e.message));
        let pernahPunya = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!pernahPunya) { pernahPunya = true; return; }
          perluMuatUlang = true;
          K.toast('Versi baru aplikasi siap. Dimuat ulang di perpindahan halaman berikutnya.', '', 5000);
        });
      });
    }
  }

  boot();
})();
