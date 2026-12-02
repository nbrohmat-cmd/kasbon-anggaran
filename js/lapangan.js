/* =========================================================================
   KASBON ANGGARAN PROYEK — lapangan.js
   Catat pengeluaran dari lapangan (foto nota, kompres, Nota Kontan Pengganti + TTD penerima, antre offline)
   dan Laporan Realisasi (rekap per akun, penjelasan selisih, bukti dikelompokkan per akun, kirim dengan PIN).
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;
  const AKTIF = ['DRAF', 'TERKUNCI'];

  /** Detail dari memori/IndexedDB dulu (instan, juga saat offline), lalu segarkan dari server. */
  K.detailCepat = async function (no, saatSegar) {
    let lokal = K.s.detail[no] || await K.idb.get('kv', 'det:' + K.s.email + ':' + no);
    const segar = K.ambilDetail(no, !!lokal).then(d => { if (lokal && K.hash(d) !== K.hash(lokal) && saatSegar) saatSegar(d); return d; });
    if (lokal) { segar.catch(() => { }); return lokal; }
    return segar;
  };

  /** Entri offline (outbox) untuk kasbon ini. */
  async function antreanKasbon(no) {
    const semua = await K.idb.all('outbox');
    return semua.filter(x => x.v.email === K.s.email && x.v.aksi === 'pengeluaran.simpan' && x.v.payload.no === no).map(x => x.v);
  }

  /** Bantalan tanda tangan (canvas). Mengembalikan { el, ambil(), kosong() }. */
  function bantalanTtd() {
    const el = K.el('<div class="stack" style="gap:6px"><canvas class="sig" width="600" height="200" aria-label="Area tanda tangan"></canvas><div class="row between"><span class="tiny muted">Tanda tangan penerima uang / penjual (opsional)</span><button class="btn xs ghost" type="button">' + ic('ink_eraser') + 'Hapus</button></div></div>');
    const cv = K.$('canvas', el), g = cv.getContext('2d');
    let gambar = false, ada = false, x0 = 0, y0 = 0;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const bersih = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); ada = false; };
    bersih();
    g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1E1B4B';
    cv.addEventListener('pointerdown', e => { gambar = true; [x0, y0] = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!gambar) return; const [x, y] = pos(e); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); x0 = x; y0 = y; ada = true; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, () => { gambar = false; }));
    K.$('button', el).addEventListener('click', bersih);
    return { el, kosong: () => !ada, ambil: () => ada ? { data: cv.toDataURL('image/png').split(',')[1], mime: 'image/png' } : null };
  }

  /* ======================= CATAT PENGELUARAN ======================= */
  function halamanCatat(p) {
    const no = p.no, idEdit = p.id || '';
    const masih = K.penjaga();
    K.pasang({ judul: 'Catat Pengeluaran', supra: no, kembali: K.urlKasbon(no), html: '<div class="sk" style="height:140px;margin-bottom:14px"></div><div class="sk" style="height:360px"></div>' });
    K.detailCepat(no, d => { if (masih() && !K.saatIni._catatKotor) gambar(d); }).then(gambar).catch(e => {
      if (!masih()) return;
      K.pasang({ judul: 'Catat Pengeluaran', kembali: K.urlKasbon(no), html: '<div class="card">' + K.kosong('Tidak bisa memuat kasbon', e.message) + '</div>' });
    });

    async function gambar(d) {
      if (!masih()) return;
      const k = d.kasbon;
      if (!d.bisa.catatPengeluaran) {
        K.pasang({ judul: 'Catat Pengeluaran', kembali: K.urlKasbon(no), html: '<div class="card">' + K.kosong('Pengeluaran tidak bisa dicatat', k.status === 'DILAPORKAN' || k.status === 'PENYELESAIAN' || k.status === 'SELESAI' ? 'Laporan realisasi kasbon ini sudah dikirim.' : 'Catatan pengeluaran dibuka setelah dana diserahkan Kasir.', '<a class="btn sm" style="margin-top:12px" href="' + K.urlKasbon(no) + '">Lihat kasbon</a>') + '</div>' });
        return;
      }
      const entri = d.pengeluaran.filter(e => AKTIF.indexOf(e.status) > -1);
      const lama = idEdit ? entri.find(e => e.id === idEdit) : null;
      if (idEdit && (!lama || lama.status !== 'DRAF')) { K.toast('Entri tidak ditemukan atau sudah terkunci.', 'warn'); K.ke('#/catat/' + encodeURIComponent(no)); return; }
      const antre = await antreanKasbon(no);
      const maksNk = Number(K.pengaturan('NK_MAKS_PER_ENTRI')) || 0, persenNk = Number(K.pengaturan('NK_MAKS_PERSEN')) || 0;
      const nkLain = entri.filter(e => e.nk && e.id !== idEdit).reduce((s, e) => s + e.nominal, 0) + antre.filter(a => a.payload.nk).reduce((s, a) => s + a.payload.nominal, 0);
      const batasNk = Math.floor(k.cair * persenNk / 100);

      const st = lama ? { tgl: lama.tgl, kodeAkun: lama.kodeAkun, uraian: lama.uraian, nominal: lama.nominal, noNota: lama.nk ? '' : lama.noNota, nk: !!lama.nk, alasan: lama.nk ? lama.nk.alasan : '', penjual: lama.nk ? lama.nk.penjual : '', ket: lama.nk ? lama.nk.keterangan : '', buktiLama: lama.bukti.slice(), hapus: [], fotos: [] }
        : Object.assign({ tgl: K.hariIni(), kodeAkun: d.akun.length === 1 ? d.akun[0].kodeAkun : '', uraian: '', nominal: 0, noNota: '', nk: false, alasan: '', penjual: '', ket: '', buktiLama: [], hapus: [], fotos: [] }, K.ls.get('catat:' + no, {}), { fotos: [], buktiLama: [], hapus: [] });

      if (!lama && K.query().nk === '1') st.nk = true;
      const tercatatAkun = {};
      entri.forEach(e => { tercatatAkun[e.kodeAkun] = (tercatatAkun[e.kodeAkun] || 0) + e.nominal; });
      antre.forEach(a => { tercatatAkun[a.payload.kodeAkun] = (tercatatAkun[a.payload.kodeAkun] || 0) + a.payload.nominal; });
      const tercatat = Object.values(tercatatAkun).reduce((s, v) => s + v, 0);
      const pct = k.cair ? Math.min(100, Math.round(tercatat / k.cair * 100)) : 0;
      const sisaHari = K.selisihHari(K.hariIni(), k.tempo);

      const html = '<div class="page-h only-d"><div><div class="crumb"><a href="' + K.urlKasbon(no) + '">' + esc(no) + '</a>' + ic('chevron_right') + (lama ? 'Ubah entri' : 'Catat pengeluaran') + '</div><h1>' + (lama ? 'Ubah Catatan Pengeluaran' : 'Catat Pengeluaran') + '</h1><p>' + esc(k.pek) + '</p></div><a class="btn ghost" href="#/realisasi/' + encodeURIComponent(no) + '">' + ic('receipt_long') + 'Susun Laporan</a></div>' +
        '<section class="dana"><div class="lbl"><span>' + ic('account_balance_wallet') + ' SISA DANA DI TANGAN</span><span class="tag">' + (sisaHari < 0 ? 'Lewat tempo ' + (-sisaHari) + ' hari' : 'Lapor ' + sisaHari + ' hari lagi') + '</span></div><div class="val"><small>Rp</small>' + K.rp(k.cair - tercatat, false) + '</div>' +
        '<div class="inner"><div><span>Tercatat keluar (' + pct + '%)</span><b>' + K.rp(tercatat) + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div><div><span>Total dicairkan</span><b>' + K.rp(k.cair) + '</b></div>' + (antre.length ? '<div><span>Menunggu sinyal</span><b>' + antre.length + ' entri</b></div>' : '') + '</div></section>' +
        '<div class="grid g-side"><form class="card stack" id="f-catat" novalidate>' +
        '<div class="card-h" style="margin:0"><div><h2>' + (lama ? 'Ubah entri' : 'Nota baru') + '</h2><p>Foto nota segera setelah belanja supaya bukti tidak hilang.</p></div>' + (lama && lama.nk ? '<span class="chip c-nk">' + esc(lama.noNota) + '</span>' : '') + '</div>' +
        '<div class="lbl-h">' + ic('photo_camera') + ' <span id="lbl-foto">Foto nota / bukti</span> <span class="opt">wajib, maks 4</span></div><div class="shots" id="shots"></div>' +
        '<input id="in-kamera" type="file" accept="image/*" capture="environment" hidden><input id="in-galeri" type="file" accept="image/*" multiple hidden>' +
        '<div class="grid g2"><div class="field"><label for="c-tgl">Tanggal belanja</label><input id="c-tgl" type="date" max="' + K.hariIni() + '" value="' + esc(st.tgl) + '"></div>' +
        '<div class="field"><label for="c-nom">Nominal</label><div class="money big"><span>Rp</span><input id="c-nom" inputmode="numeric" placeholder="0" value="' + (st.nominal ? K.rp(st.nominal, false) : '') + '"></div></div></div>' +
        '<div class="field"><label>Akun COA</label><div class="chips-pick" id="akun-pick"></div></div>' +
        '<div class="field"><label for="c-ur">Uraian belanja</label><input id="c-ur" maxlength="200" placeholder="Mis. Makan siang 6 tukang" value="' + esc(st.uraian) + '"></div>' +
        '<div class="field"><label>Jenis bukti</label><div class="seg" id="jenis-bukti"><button type="button" data-nk="0">' + ic('receipt') + 'Ada nota</button><button type="button" data-nk="1">' + ic('edit_document') + 'Nota tidak ada</button></div><span class="hint" id="nk-hint"></span></div>' +
        '<div id="blok-nota"><div class="field"><label for="c-nota">No. nota / faktur <span class="opt">opsional</span></label><input id="c-nota" maxlength="60" value="' + esc(st.noNota) + '"></div></div>' +
        '<div id="blok-nk" class="stack"><div class="note warn">' + ic('edit_document') + '<div><b>Nota Kontan Pengganti</b>Dibuat otomatis oleh aplikasi dan diperiksa Cost Control. Maks ' + K.rp(maksNk) + ' per transaksi dan ' + persenNk + '% dari dana dicairkan (sisa kuota <b style="display:inline" id="kuota-nk"></b>).</div></div>' +
        '<div class="field"><label>Alasan nota tidak ada</label><div class="chips-pick" id="alasan">' + Object.keys(K.ALASAN_NK).map(a => '<button type="button" data-a="' + a + '">' + esc(K.ALASAN_NK[a]) + '</button>').join('') + '</div></div>' +
        '<div class="field"><label for="c-penjual">Nama / tempat penjual</label><input id="c-penjual" maxlength="120" placeholder="Mis. Warung Bu Sri, Jl. Raya Waru" value="' + esc(st.penjual) + '"></div>' +
        '<div class="field"><label for="c-ket">Keterangan</label><textarea id="c-ket" maxlength="300" placeholder="Mis. Warung tidak menyediakan nota, pembayaran tunai">' + esc(st.ket) + '</textarea></div><div id="ttd-wadah"></div></div>' +
        '<div class="err" id="c-err" role="alert" style="color:var(--coral-ink);font-weight:600"></div>' +
        '<div class="row"><button class="btn lg" type="submit" id="c-simpan" style="flex:1">' + ic('save') + (lama ? 'Simpan Perubahan' : 'Simpan Nota') + '</button>' + (lama ? '<button class="btn rose" type="button" id="c-hapus">' + ic('delete') + 'Hapus</button>' : '') + '</div></form>' +
        '<div class="stack"><div class="card"><div class="card-h"><div><h3>Per akun</h3><p>Disetujui vs tercatat</p></div></div><div class="stack" style="gap:12px" id="per-akun"></div></div>' +
        '<div class="card"><div class="card-h"><div><h3>Sudah tercatat <span class="chip outline">' + (entri.length + antre.length) + '</span></h3><p>Ketuk untuk mengubah selama laporan belum dikirim</p></div></div><div class="list" id="daftar-entri"></div>' +
        '<a class="btn soft block" style="margin-top:12px" href="#/realisasi/' + encodeURIComponent(no) + '">' + ic('receipt_long') + 'Jadikan Laporan Realisasi</a></div></div></div>';

      K.pasang({
        judul: lama ? 'Ubah Catatan' : 'Catat Pengeluaran', supra: no, kembali: K.urlKasbon(no), html, tetapGulir: K.saatIni._catatGambar === no + idEdit,
        init: el => {
          K.saatIni._catatGambar = no + idEdit;
          const ttd = bantalanTtd();
          K.$('#ttd-wadah', el).appendChild(ttd.el);
          const simpanDraf = K.debounce(() => { if (!lama) K.ls.set('catat:' + no, { tgl: st.tgl, kodeAkun: st.kodeAkun, uraian: st.uraian, nominal: st.nominal, noNota: st.noNota, nk: st.nk, alasan: st.alasan, penjual: st.penjual, ket: st.ket }); }, 300);
          const kotor = () => { K.saatIni._catatKotor = true; simpanDraf(); };

          const gambarAkun = () => {
            const c = K.ix.coa[st.kodeAkun] || {};
            const daftarAkun = d.akun.map(a => a.kodeAkun);
            const tambahan = st.kodeAkun && daftarAkun.indexOf(st.kodeAkun) === -1 ? [st.kodeAkun] : [];
            K.$('#akun-pick', el).innerHTML = d.akun.map(a => {
              const sisa = a.disetujui - (tercatatAkun[a.kodeAkun] || 0);
              return '<button type="button" class="' + (a.kodeAkun === st.kodeAkun ? 'on' : '') + '" data-akun="' + esc(a.kodeAkun) + '"><span class="mono">' + esc(a.kodeAkun) + '</span> ' + esc(a.namaAkun) + ' <small style="opacity:.75">· sisa ' + K.rpS(sisa) + '</small></button>';
            }).join('') + tambahan.map(kd => '<button type="button" class="on" data-akun="' + esc(kd) + '"><span class="mono">' + esc(kd) + '</span> ' + esc(K.namaAkun(kd)) + ' <span class="chip c-revisi">Tanpa pengajuan</span></button>').join('') +
              '<button type="button" data-akun-lain>' + ic('add') + 'Akun lain (tanpa pengajuan)</button>';
            const faktural = !!c.faktural;
            if (faktural && st.nk) st.nk = false;
            K.$('[data-nk="1"]', el).disabled = faktural;
            K.$('#nk-hint', el).textContent = faktural ? 'Akun ' + st.kodeAkun + ' wajib faktur/nota asli, nota kontan tidak bisa dipakai.' : '';
            gambarJenis();
          };
          const gambarJenis = () => {
            K.$$('#jenis-bukti button', el).forEach(b => b.classList.toggle('on', (b.getAttribute('data-nk') === '1') === st.nk));
            K.$('#blok-nota', el).hidden = st.nk; K.$('#blok-nk', el).hidden = !st.nk;
            K.$('#lbl-foto', el).textContent = st.nk ? 'Foto pendukung (barang, lokasi, atau bukti bayar)' : 'Foto nota / bukti';
            K.$$('#alasan button', el).forEach(b => b.classList.toggle('on', b.getAttribute('data-a') === st.alasan));
            K.$('#kuota-nk', el).textContent = K.rp(Math.max(0, batasNk - nkLain));
          };
          const gambarFoto = () => {
            const n = st.buktiLama.length + st.fotos.length;
            K.$('#shots', el).innerHTML = st.buktiLama.map(id => '<div class="shot"><img data-berkas="' + esc(id) + '" alt="Bukti"><button type="button" class="x" data-hapus-lama="' + esc(id) + '" aria-label="Hapus foto">' + ic('close') + '</button></div>').join('') +
              st.fotos.map((f, i) => '<div class="shot"><img src="' + f.pratinjau + '" alt="Foto ' + (i + 1) + '"><span class="sz">' + Math.round(f.ukuran / 1024) + ' KB</span><button type="button" class="x" data-hapus-baru="' + i + '" aria-label="Hapus foto">' + ic('close') + '</button></div>').join('') +
              (n < 4 ? '<button type="button" class="cam" data-kamera>' + ic('add_a_photo') + (n ? 'Tambah' : 'Ambil foto') + '</button>' + (n ? '' : '<button type="button" class="cam" data-galeri>' + ic('photo_library') + 'Galeri</button>') : '');
            K.isiGambar(K.$('#shots', el));
          };
          const gambarSamping = () => {
            K.$('#per-akun', el).innerHTML = d.akun.map(a => {
              const t = tercatatAkun[a.kodeAkun] || 0, p2 = a.disetujui ? Math.round(t / a.disetujui * 100) : 0;
              return '<div><div class="row between nowrap small"><span><span class="mono bold">' + esc(a.kodeAkun) + '</span> ' + esc(a.namaAkun) + '</span><b class="num">' + p2 + '%</b></div><div class="bar ' + (p2 > 100 ? 'coral' : p2 >= 90 ? 'amber' : 'green') + '" style="margin:6px 0 4px"><i style="width:' + Math.min(100, p2) + '%"></i></div><div class="tiny muted">' + K.rp(t) + ' dari ' + K.rp(a.disetujui) + (p2 > 100 ? ' · <b style="color:var(--coral-ink)">wajib penjelasan saat lapor</b>' : '') + '</div></div>';
            }).join('') + Object.keys(tercatatAkun).filter(kd => !d.akun.some(a => a.kodeAkun === kd)).map(kd => '<div class="row between nowrap small"><span><span class="mono bold">' + esc(kd) + '</span> ' + esc(K.namaAkun(kd)) + ' <span class="chip c-revisi">Tanpa pengajuan</span></span><b class="num">' + K.rp(tercatatAkun[kd]) + '</b></div>').join('');
            K.$('#daftar-entri', el).innerHTML = (antre.map(a => '<div class="entry"><span class="thumb">' + (a.payload.fotos[0] ? '<img src="data:' + a.payload.fotos[0].mime + ';base64,' + a.payload.fotos[0].data + '" alt="">' : ic('receipt')) + '</span><div class="t"><b>' + esc(a.payload.uraian) + '</b><small>' + esc(K.tgl(a.payload.tgl)) + ' · ' + esc(a.payload.kodeAkun) + '</small><small><span class="chip c-tunggu">' + ic('cloud_upload') + ' Menunggu sinyal</span></small></div><b class="num">' + K.rp(a.payload.nominal) + '</b></div>').join('') +
              entri.slice().reverse().map(e => '<a class="entry" ' + (e.status === 'DRAF' ? 'href="#/catat/' + encodeURIComponent(no) + '/' + esc(e.id) + '"' : '') + '>' + (e.bukti[0] ? '<span class="thumb"><img data-berkas="' + esc(e.bukti[0]) + '" alt=""></span>' : '<span class="thumb">' + ic('receipt') + '</span>') + '<div class="t"><b>' + esc(e.uraian) + '</b><small>' + esc(K.tgl(e.tgl)) + ' · ' + esc(e.kodeAkun) + ' ' + esc(K.namaAkun(e.kodeAkun)) + '</small><small>' + (e.nk ? '<span class="chip c-nk">Nota Kontan</span> ' : '') + (e.tanpaPengajuan ? '<span class="chip c-revisi">Tanpa pengajuan</span> ' : '') + (e.status === 'TERKUNCI' ? '<span class="chip">' + ic('lock') + ' Terkunci</span>' : '') + '</small></div><b class="num">' + K.rp(e.nominal) + '</b></a>').join('')) ||
              K.kosong('Belum ada catatan', 'Nota pertama Anda akan muncul di sini.');
            K.isiGambar(K.$('#daftar-entri', el));
          };
          gambarAkun(); gambarFoto(); gambarSamping();

          const tambahFoto = async files => {
            const sisa = 4 - st.buktiLama.length - st.fotos.length;
            for (const f of Array.from(files).slice(0, sisa)) {
              try { st.fotos.push(await K.kompresFoto(f)); } catch (er) { K.galat(er); }
            }
            gambarFoto(); kotor();
          };
          K.$('#in-kamera', el).addEventListener('change', e => { tambahFoto(e.target.files); e.target.value = ''; });
          K.$('#in-galeri', el).addEventListener('change', e => { tambahFoto(e.target.files); e.target.value = ''; });
          K.on(el, 'click', '[data-kamera]', () => K.$('#in-kamera', el).click());
          K.on(el, 'click', '[data-galeri]', () => K.$('#in-galeri', el).click());
          K.on(el, 'click', '[data-hapus-baru]', (e, t) => { st.fotos.splice(+t.getAttribute('data-hapus-baru'), 1); gambarFoto(); });
          K.on(el, 'click', '[data-hapus-lama]', (e, t) => { const id = t.getAttribute('data-hapus-lama'); st.hapus.push(id); st.buktiLama = st.buktiLama.filter(x => x !== id); gambarFoto(); kotor(); });
          K.on(el, 'click', '[data-akun]', (e, t) => { st.kodeAkun = t.getAttribute('data-akun'); gambarAkun(); kotor(); });
          K.on(el, 'click', '[data-akun-lain]', async () => {
            const kd = await K.pilihAkun(k.pt, []);
            if (kd) { st.kodeAkun = kd; gambarAkun(); kotor(); }
          });
          K.on(el, 'click', '#jenis-bukti button', (e, t) => { if (t.disabled) return; st.nk = t.getAttribute('data-nk') === '1'; gambarJenis(); kotor(); });
          K.on(el, 'click', '#alasan button', (e, t) => { st.alasan = t.getAttribute('data-a'); gambarJenis(); kotor(); });
          K.$('#c-nom', el).addEventListener('input', e => { st.nominal = K.angka(e.target.value); e.target.value = st.nominal ? K.rp(st.nominal, false) : ''; kotor(); });
          [['#c-tgl', 'tgl'], ['#c-ur', 'uraian'], ['#c-nota', 'noNota'], ['#c-penjual', 'penjual'], ['#c-ket', 'ket']].forEach(([s, f]) => K.$(s, el).addEventListener('input', e => { st[f] = e.target.value; kotor(); }));

          const periksa = () => {
            if (!st.tgl || st.tgl > K.hariIni()) return 'Tanggal belanja tidak boleh di masa depan.';
            if (!st.kodeAkun) return 'Pilih akun COA.';
            if (String(st.uraian).trim().length < 3) return 'Tulis uraian belanja.';
            if (!(st.nominal > 0)) return 'Isi nominal belanja.';
            if (st.buktiLama.length + st.fotos.length < 1) return 'Foto bukti wajib dilampirkan.';
            if (st.nk) {
              if (!st.alasan) return 'Pilih alasan nota tidak ada.';
              if (String(st.penjual).trim().length < 2) return 'Isi nama atau tempat penjual.';
              if (String(st.ket).trim().length < 5) return 'Tulis keterangan mengapa nota tidak ada.';
              if (maksNk && st.nominal > maksNk) return 'Nota kontan maksimal ' + K.rp(maksNk) + ' per transaksi.';
              if (persenNk && nkLain + st.nominal > batasNk) return 'Kuota nota kontan kasbon ini tinggal ' + K.rp(Math.max(0, batasNk - nkLain)) + ' (' + persenNk + '% dana dicairkan).';
            }
            return '';
          };
          K.$('#f-catat', el).addEventListener('submit', async e => {
            e.preventDefault();
            const salah = periksa();
            K.$('#c-err', el).textContent = salah;
            if (salah) return;
            const payload = {
              no, id: idEdit, tgl: st.tgl, kodeAkun: st.kodeAkun, uraian: st.uraian.trim(), nominal: st.nominal, noNota: st.nk ? '' : st.noNota,
              fotos: st.fotos.map(f => ({ data: f.data, mime: f.mime })), hapusBukti: st.hapus,
              nk: st.nk ? { alasan: st.alasan, penjual: st.penjual.trim(), keterangan: st.ket.trim(), ttd: ttd.ambil() } : null, _reqId: K.uid()
            };
            const label = st.uraian.trim() + ' ' + K.rp(st.nominal);
            const bersihkan = () => { K.ls.del('catat:' + no); K.saatIni._catatKotor = false; K.saatIni._catatGambar = ''; };
            await K.sibuk(K.$('#c-simpan', el), async () => {
              const keOutbox = async () => {
                if (idEdit) throw new Error('Perubahan entri butuh sinyal. Coba lagi saat online.');
                await K.antreOutbox('pengeluaran.simpan', payload, label);
                bersihkan();
                K.toast('Tanpa sinyal: nota disimpan di HP dan terkirim otomatis saat online.', 'warn', 5000);
                gambar(d);
              };
              try {
                if (!navigator.onLine) return await keOutbox();
                const r = await K.api('pengeluaran.simpan', payload, { tulis: true, timeout: 120000 });
                // pratinjau foto baru masuk cache gambar supaya tidak diunduh ulang
                const baru = r.bukti.slice(r.bukti.length - st.fotos.length);
                baru.forEach((id, i) => { K.idb.set('img', id, st.fotos[i].pratinjau); K.idb.set('img', id + ':k', st.fotos[i].pratinjau); });
                // perbarui detail secara optimistis, server menyegarkan di belakang
                const e2 = { id: r.id, tgl: payload.tgl, kodeAkun: payload.kodeAkun, uraian: payload.uraian, nominal: payload.nominal, noNota: r.noNota, bukti: r.bukti, status: 'DRAF', tanpaPengajuan: r.tanpaPengajuan, jenisBukti: r.jenisBukti, noLaporan: '',
                  nk: payload.nk ? { no: r.noNota, alasan: payload.nk.alasan, penjual: payload.nk.penjual, keterangan: payload.nk.keterangan, status: 'MENUNGGU', catatan: '' } : null };
                const d2 = Object.assign({}, d, { pengeluaran: d.pengeluaran.filter(x => x.id !== r.id).concat([e2]), _t: Date.now() });
                K.s.detail[no] = d2; K.idb.set('kv', 'det:' + K.s.email + ':' + no, d2);
                bersihkan();
                K.toast((r.jenisBukti === 'NOTA_KONTAN' ? 'Nota kontan ' + r.noNota : 'Nota') + ' tersimpan. Dana di tangan ' + K.rp(r.danaDiTangan) + '.', 'ok');
                if (idEdit) K.ke('#/catat/' + encodeURIComponent(no));
                else gambar(d2);
              } catch (er) {
                if (er.code === 'JARINGAN' || er.code === 'TIMEOUT') return keOutbox().catch(K.galat);
                K.$('#c-err', el).textContent = er.message;
              }
            });
          });
          const hapus = K.$('#c-hapus', el);
          if (hapus) hapus.addEventListener('click', async () => {
            if (!(await K.konfirmasi('Hapus entri?', 'Catatan "' + esc(lama.uraian) + '" ' + K.rp(lama.nominal) + ' beserta fotonya akan dihapus.', 'Hapus', 'danger'))) return;
            try {
              await K.sibuk(hapus, () => K.api('pengeluaran.hapus', { id: idEdit }, { tulis: true }));
              const d2 = Object.assign({}, d, { pengeluaran: d.pengeluaran.filter(x => x.id !== idEdit), _t: Date.now() });
              K.s.detail[no] = d2; K.idb.set('kv', 'det:' + K.s.email + ':' + no, d2);
              K.toast('Entri dihapus.', 'ok'); K.ke('#/catat/' + encodeURIComponent(no));
            } catch (er) { K.galat(er); }
          });
        }
      });
    }
  }
  K.rute('catat/:no', halamanCatat);
  K.rute('catat/:no/:id', halamanCatat);

  /* ======================= DAFTAR LAPORAN REALISASI ======================= */
  K.rute('realisasi', function () {
    const semua = K.kasbonTerlihat();
    const milik = semua.filter(k => k.pem === K.s.email && (['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1)).sort((a, b) => (a.tempo || '').localeCompare(b.tempo || ''));
    const lap = semua.filter(k => k.lap).sort((a, b) => (b.lap.tgl || '').localeCompare(a.lap.tgl || ''));
    const kartu = k => {
      const sisaHari = K.selisihHari(K.hariIni(), k.tempo || K.hariIni());
      const pct = k.cair ? Math.min(100, Math.round(k.tercatat / k.cair * 100)) : 0;
      return '<div class="card flat" style="padding:16px"><div class="row between"><b class="mono small">' + esc(k.no) + '</b>' + (k.lap && k.lap.st === 'REVISI' ? K.chipLap('REVISI') : sisaHari < 0 ? '<span class="chip c-telat">Lewat ' + (-sisaHari) + ' hari</span>' : '<span class="chip c-tunggu">' + sisaHari + ' hari lagi</span>') + '</div>' +
        '<div class="bold" style="margin:6px 0 2px">' + esc(k.pek) + '</div><div class="small muted">Tempo ' + esc(K.tgl(k.tempo)) + ' · ' + esc(K.namaPt(k.pt)) + '</div>' +
        '<div class="row between small" style="margin-top:12px"><span>Tercatat ' + K.rp(k.tercatat) + '</span><span class="muted">dari ' + K.rp(k.cair) + '</span></div><div class="bar" style="margin:6px 0 12px"><i style="width:' + pct + '%"></i></div>' +
        '<div class="row"><a class="btn sm ghost" href="#/catat/' + encodeURIComponent(k.no) + '">' + ic('photo_camera') + 'Catat Nota</a><a class="btn sm" href="#/realisasi/' + encodeURIComponent(k.no) + '">' + ic('receipt_long') + 'Susun Laporan</a></div></div>';
    };
    K.pasang({
      judul: 'Laporan Realisasi', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Realisasi</div><h1>Laporan Realisasi</h1><p>Catat nota bertahap, lalu jadikan laporan realisasi per akun sebelum jatuh tempo.</p></div></div>' +
        (milik.length ? '<div class="card"><div class="card-h"><div><h2>Perlu dilaporkan <span class="chip c-telat">' + milik.length + '</span></h2><p>Kasbon Anda yang dananya sudah cair</p></div></div><div class="grid g3">' + milik.map(kartu).join('') + '</div></div>' : '') +
        '<div class="card"><div class="card-h"><div><h2>Riwayat laporan</h2><p>Semua laporan realisasi yang bisa Anda lihat</p></div></div>' +
        (lap.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>No. Laporan</th><th>Kasbon</th><th>Pemohon</th><th>Tgl lapor</th><th class="rp">Realisasi</th><th class="rp">Diterima</th><th class="rp">Selisih netto</th><th>Status</th></tr></thead><tbody>' +
          lap.map(k => '<tr class="klik" data-no="' + esc(k.no) + '"><td data-l="No."><b class="mono">' + esc(k.lap.no) + '</b></td><td data-l="Kasbon"><span class="mono small">' + esc(k.no) + '</span><div class="small muted">' + esc(k.pek) + '</div></td><td data-l="Pemohon">' + esc(k.nmPem) + '</td><td data-l="Tgl">' + esc(K.tgl(k.lap.tgl)) + '</td><td class="rp" data-l="Realisasi">' + K.rp(k.lap.real) + '</td><td class="rp" data-l="Diterima">' + (k.lap.terima === null ? '—' : K.rp(k.lap.terima)) + '</td><td class="rp" data-l="Netto">' + (k.lap.netto === null ? '—' : (k.lap.netto > 0 ? 'Kembali ' : k.lap.netto < 0 ? 'Kurang ' : '') + K.rp(Math.abs(k.lap.netto))) + '</td><td data-l="Status">' + K.chipLap(k.lap.st) + '</td></tr>').join('') + '</tbody></table></div>'
          : K.kosong('Belum ada laporan', 'Laporan realisasi yang sudah dikirim tampil di sini.')) + '</div>',
      init: el => K.on(el, 'click', 'tr[data-no]', (e, t) => K.ke(K.urlKasbon(t.getAttribute('data-no'))))
    });
  }, { hidup: true });

  /* ======================= FORM LAPORAN REALISASI ======================= */
  /** Rekap per akun dari detail kasbon (sama dengan rekapRealisasi_ di server). */
  K.rekapRealisasi = function (d) {
    const entri = d.pengeluaran.filter(e => AKTIF.indexOf(e.status) > -1);
    const peta = {};
    d.akun.forEach(a => { peta[a.kodeAkun] = { kodeAkun: a.kodeAkun, namaAkun: a.namaAkun, disetujui: a.disetujui, realisasi: 0, entri: [], nk: 0, tanpaPengajuan: false }; });
    entri.forEach(e => {
      if (!peta[e.kodeAkun]) peta[e.kodeAkun] = { kodeAkun: e.kodeAkun, namaAkun: K.namaAkun(e.kodeAkun), disetujui: 0, realisasi: 0, entri: [], nk: 0, tanpaPengajuan: true };
      const a = peta[e.kodeAkun]; a.realisasi += e.nominal; a.entri.push(e); if (e.nk) a.nk += e.nominal;
    });
    const akun = Object.values(peta).sort((a, b) => K.bandingKode(a.kodeAkun, b.kodeAkun));
    akun.forEach(a => { a.selisih = a.disetujui - a.realisasi; });
    const total = akun.reduce((s, a) => s + a.realisasi, 0), nkTotal = akun.reduce((s, a) => s + a.nk, 0);
    return { akun, entri, total, nkTotal };
  };

  K.rute('realisasi/:no', function (p) {
    const no = p.no;
    const masih = K.penjaga();
    K.pasang({ judul: 'Laporan Realisasi', supra: no, kembali: K.urlKasbon(no), html: '<div class="sk" style="height:120px;margin-bottom:14px"></div><div class="sk" style="height:380px"></div>' });
    K.detailCepat(no, d => { if (masih()) gambar(d); }).then(gambar).catch(e => masih() && K.pasang({ judul: 'Laporan Realisasi', kembali: '#/realisasi', html: '<div class="card">' + K.kosong('Tidak bisa memuat kasbon', e.message) + '</div>' }));

    function gambar(d) {
      if (!masih()) return;
      const k = d.kasbon, L = d.laporan;
      if (L && L.status !== 'REVISI') { K.ke(K.urlKasbon(no)); return; }
      const R = K.rekapRealisasi(d);
      const persenNk = Number(K.pengaturan('NK_MAKS_PERSEN')) || 0;
      const batasNk = Math.floor(R.total * persenNk / 100);
      const netto = k.cair - R.total;
      const simpanan = K.ls.get('lap:' + no, null);
      const penj = simpanan || {};
      if (!simpanan && L) L.akun.forEach(a => { if (a.penjelasan) penj[a.kodeAkun] = a.penjelasan; });
      const revisi = L && L.status === 'REVISI' ? (L.ttd || []).filter(t => t.keputusan === 'REVISI').pop() : null;
      const pending = d.pencairan.some(c => c.status === 'DICATAT');
      const sisaHari = K.selisihHari(K.hariIni(), k.tempo);

      const html = '<div class="page-h"><div><div class="crumb"><a href="#/realisasi">Realisasi</a>' + ic('chevron_right') + '<span class="mono">' + esc(no) + '</span></div><h1>Laporan Realisasi Kasbon</h1><p>' + esc(k.pek) + ' · ' + esc(K.namaPt(k.pt)) + '</p></div><div class="row"><a class="btn ghost" href="#/cetak/realisasi/' + encodeURIComponent(no) + '">' + ic('print') + 'Pratinjau Cetak</a><a class="btn soft" href="#/catat/' + encodeURIComponent(no) + '">' + ic('photo_camera') + 'Catat Nota</a></div></div>' +
        (revisi ? '<div class="note warn">' + ic('undo') + '<div><b>Laporan dikembalikan oleh ' + esc(K.PERAN_NAMA[revisi.peran]) + '</b>"' + esc(revisi.catatan) + '" Perbaiki catatan pengeluaran atau penjelasan, lalu kirim ulang.</div></div>' : '') +
        (pending ? '<div class="note bad">' + ic('hourglass_top') + '<div><b>Masih ada tahap pencairan lama yang belum dituntaskan</b>Laporan bisa dikirim setelah Keuangan menuntaskan atau membatalkan tahap tersebut. Hubungi Keuangan.</div></div>' : '') +
        '<div class="grid g4 keep2"><div class="mini" style="background:var(--lilac)"><small>Total dicairkan</small><b>' + K.rp(k.cair) + '</b><span>' + d.pencairan.filter(c => c.status === 'DISERAHKAN').length + ' tahap diserahkan</span></div>' +
        '<div class="mini" style="background:var(--sky)"><small>Total realisasi</small><b>' + K.rp(R.total) + '</b><span>' + R.entri.length + ' nota · ' + R.akun.filter(a => a.realisasi).length + ' akun</span></div>' +
        '<div class="mini" style="background:' + (netto >= 0 ? 'var(--mint)' : 'var(--rose)') + '"><small>' + (netto > 0 ? 'Sisa dikembalikan' : netto < 0 ? 'Kekurangan dibayar Kasir' : 'Selisih') + '</small><b>' + K.rp(Math.abs(netto)) + '</b><span>Perkiraan sebelum verifikasi</span></div>' +
        '<div class="mini" style="background:var(--butter)"><small>Nota kontan</small><b>' + K.rp(R.nkTotal) + '</b><span style="' + (persenNk && R.nkTotal > batasNk ? 'color:var(--coral-ink);font-weight:700' : '') + '">Batas ' + persenNk + '% = ' + K.rp(batasNk) + '</span></div></div>' +
        '<div class="card"><div class="card-h"><div><h2>Rekap per Akun</h2><p>Dibuat otomatis dari catatan pengeluaran. Akun yang melebihi nilai disetujui wajib diberi penjelasan.</p></div></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Akun</th><th class="rp">Disetujui</th><th class="rp">Realisasi</th><th class="rp">Selisih</th><th style="min-width:260px">Penjelasan selisih</th></tr></thead><tbody>' +
        R.akun.map(a => {
          const pct = a.disetujui ? Math.round(a.realisasi / a.disetujui * 100) : 0;
          const wajib = a.realisasi > a.disetujui;
          return '<tr class="' + (wajib ? 'over' : '') + '"><td data-l="Akun"><span class="mono bold">' + esc(a.kodeAkun) + '</span> ' + esc(a.namaAkun) + (a.tanpaPengajuan ? ' <span class="chip c-revisi">Tanpa pengajuan</span>' : '') + '<div class="bar ' + (pct > 100 || a.tanpaPengajuan ? 'coral' : pct >= 90 ? 'amber' : 'green') + '" style="margin-top:6px;max-width:220px"><i style="width:' + (a.tanpaPengajuan ? 100 : Math.min(100, pct)) + '%"></i></div><div class="tiny muted">' + a.entri.length + ' nota' + (a.nk ? ' · NK ' + K.rp(a.nk) : '') + '</div></td>' +
            '<td class="rp" data-l="Disetujui">' + K.rp(a.disetujui) + '</td><td class="rp" data-l="Realisasi">' + K.rp(a.realisasi) + '</td><td class="rp" data-l="Selisih" style="color:' + (a.selisih < 0 ? 'var(--coral-ink)' : 'var(--green-ink)') + '">' + K.rp(a.selisih) + '</td>' +
            '<td data-l="Penjelasan"><textarea class="inp' + (wajib && String(penj[a.kodeAkun] || '').trim().length < 5 ? ' bad' : '') + '" data-penj="' + esc(a.kodeAkun) + '" rows="2" maxlength="500" placeholder="' + (wajib ? 'Wajib: mengapa realisasi melebihi nilai disetujui?' : 'Opsional') + '">' + esc(penj[a.kodeAkun] || '') + '</textarea></td></tr>';
        }).join('') + '<tr class="tot"><td>Total</td><td class="rp">' + K.rp(k.setuju) + '</td><td class="rp">' + K.rp(R.total) + '</td><td class="rp">' + K.rp(k.setuju - R.total) + '</td><td></td></tr></tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><div><h2>Bukti per Akun</h2><p>Foto nota dikelompokkan sesuai akun COA. Buka untuk memeriksa.</p></div></div><div class="stack" style="gap:10px">' +
        R.akun.filter(a => a.entri.length).map(a => '<details class="akun-card"><summary class="hd" style="cursor:pointer"><span class="code-badge">' + esc(a.kodeAkun) + '</span><b>' + esc(a.namaAkun) + '</b><span class="chip outline" style="margin-left:auto">' + a.entri.length + ' nota · ' + K.rp(a.realisasi) + '</span></summary><div class="list" style="margin-top:10px">' +
          a.entri.map(e => '<div class="entry">' + (e.bukti[0] ? '<span class="thumb" data-foto="' + esc(e.bukti[0]) + '"><img data-berkas="' + esc(e.bukti[0]) + '" alt=""></span>' : '') + '<div class="t"><b>' + esc(e.uraian) + '</b><small>' + esc(K.tgl(e.tgl)) + (e.noNota ? ' · ' + esc(e.noNota) : '') + ' · ' + e.bukti.length + ' foto</small>' + (e.nk ? '<small><span class="chip c-nk">Nota Kontan</span> ' + esc(K.ALASAN_NK[e.nk.alasan] || '') + '</small>' : '') + '</div><b class="num">' + K.rp(e.nominal) + '</b>' + (e.status === 'DRAF' ? '<a class="icon-btn" href="#/catat/' + encodeURIComponent(no) + '/' + esc(e.id) + '" aria-label="Ubah">' + ic('edit') + '</a>' : '') + '</div>').join('') + '</div></details>').join('') +
        (R.entri.length ? '' : K.kosong('Belum ada catatan pengeluaran', 'Catat nota dulu sebelum menyusun laporan.', '<a class="btn sm" style="margin-top:12px" href="#/catat/' + encodeURIComponent(no) + '">' + ic('photo_camera') + 'Catat Nota</a>')) + '</div></div>' +
        '<div class="card tint"><div class="decision"><span class="tile lilac" style="width:48px;height:48px;border-radius:16px;display:grid;place-items:center">' + ic('send') + '</span><div class="t"><h3 style="margin:0;font-size:17px">Kirim laporan realisasi</h3><p class="small muted" style="margin:2px 0 0" id="lap-cek">' + (sisaHari < 0 ? 'Sudah lewat jatuh tempo ' + (-sisaHari) + ' hari.' : 'Jatuh tempo ' + K.tgl(k.tempo) + '.') + ' Setelah dikirim, catatan pengeluaran terkunci dan diperiksa Kabag → Cost Control → Keuangan.</p></div>' +
        '<button class="btn lg" type="button" id="lap-kirim"' + (!d.bisa.kirimLaporan || !R.entri.length ? ' disabled' : '') + '>' + ic('draw') + 'Jadikan Laporan &amp; TTD</button></div><div class="err" id="lap-err" style="color:var(--coral-ink);font-weight:600;margin-top:8px"></div></div>';

      K.pasang({
        judul: 'Laporan Realisasi', supra: no, kembali: K.urlKasbon(no), html, tetapGulir: K.saatIni._lapGambar === no,
        init: el => {
          K.saatIni._lapGambar = no;
          el.addEventListener('input', e => {
            const kd = e.target.getAttribute('data-penj'); if (!kd) return;
            penj[kd] = e.target.value; K.ls.set('lap:' + no, penj);
            const a = R.akun.find(x => x.kodeAkun === kd);
            e.target.classList.toggle('bad', a.realisasi > a.disetujui && e.target.value.trim().length < 5);
          });
          K.on(el, 'click', '[data-foto]', (e, t) => K.lihatBerkas(t.getAttribute('data-foto')));
          K.$('#lap-kirim', el).addEventListener('click', async () => {
            const kurang = R.akun.filter(a => a.realisasi > a.disetujui && String(penj[a.kodeAkun] || '').trim().length < 5);
            if (kurang.length) { K.$('#lap-err', el).textContent = 'Tulis penjelasan untuk akun ' + kurang.map(a => a.kodeAkun).join(', ') + ' (realisasi melebihi disetujui).'; const t = K.$('[data-penj="' + kurang[0].kodeAkun + '"]', el); t.focus(); t.scrollIntoView({ block: 'center' }); return; }
            if (persenNk && R.nkTotal > batasNk) { K.$('#lap-err', el).textContent = 'Nota kontan ' + K.rp(R.nkTotal) + ' melebihi ' + persenNk + '% realisasi (' + K.rp(batasNk) + '). Lengkapi nota asli untuk sebagian pengeluaran.'; return; }
            K.$('#lap-err', el).textContent = '';
            const kirimPenj = {};
            R.akun.forEach(a => { if (penj[a.kodeAkun]) kirimPenj[a.kodeAkun] = String(penj[a.kodeAkun]).trim(); });
            const ok = await K.mintaPin('Kirim laporan realisasi', 'Realisasi <b>' + K.rp(R.total) + '</b> dari dana ' + K.rp(k.cair) + ' (' + R.entri.length + ' nota). Catatan pengeluaran akan dikunci.', pin => K.api('laporan.kirim', { no, pin, penjelasan: kirimPenj }, { tulis: true, sesudah: K.sesudahUntuk(no) }));
            if (!ok) return;
            K.ls.del('lap:' + no);
            K.toast('Laporan ' + ok.noLaporan + ' terkirim ke Kabag.', 'ok');
            K.muatUlangDetail(no);
            K.ke(K.urlKasbon(no));
          });
        }
      });
    }
  });
})();
