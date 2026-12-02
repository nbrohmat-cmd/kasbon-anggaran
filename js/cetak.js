/* =========================================================================
   KASBON ANGGARAN PROYEK — cetak.js
   Cetak A4 formal (bukan gaya pastel): form KASBON ANGGARAN pengajuan & realisasi dengan 6 kotak TTD QR
   urut kertas perusahaan, lampiran rincian analisa, rekap bukti & foto per akun, slip Nota Kontan Pengganti (½ A4),
   TANDA TERIMA kasbon (½ A4 × 2 lembar: Kasir & pengaju, TTD basah + QR Keuangan),
   laporan (A4 landscape) dan evaluasi anggaran. "Simpan PDF" memakai dialog cetak peramban.
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;
  /** Urutan kotak tanda tangan sesuai form kertas KASBON ANGGARAN. */
  const KOTAK = [
    { peran: 'PELAKSANA', h: 'Dibuat', f: 'Pelaksana' },
    { peran: 'KASIR', h: 'Diketahui', f: 'Kasir' },
    { peran: 'KEUANGAN', h: 'Diketahui', f: 'Keuangan' },
    { peran: 'COST_CONTROL', h: 'Diperiksa', f: 'Cost Control' },
    { peran: 'KABAG', h: 'Diperiksa', f: 'Kabag / Manajer Proyek' },
    { peran: 'DIRUT', h: 'Disetujui', f: 'Direktur Utama' }
  ];

  /** Pasang halaman cetak (menggantikan kerangka aplikasi). */
  function pasangCetak(o) {
    const app = document.getElementById('app');
    app.innerHTML = '<div class="print-view"><div class="print-bar no-print"><div class="row nowrap"><a class="btn ghost sm" href="' + esc(o.kembali) + '">' + ic('arrow_back') + 'Kembali</a><div><b>' + esc(o.judul) + '</b><div class="tiny muted" id="ck-status">' + esc(o.ket || 'Pilih "Simpan sebagai PDF" di dialog cetak untuk membuat PDF.') + '</div></div></div>' +
      '<div class="row">' + (o.opsi || '') + '<button class="btn" type="button" id="ck-cetak">' + ic('print') + 'Cetak / Simpan PDF</button></div></div><div id="kertas">' + o.html + '</div></div>';
    document.title = o.namaBerkas || o.judul;
    window.scrollTo(0, 0);
    K.$('#ck-cetak').addEventListener('click', () => window.print());
    if (o.init) o.init(K.$('#kertas'));
    muatGambarCetak(K.$('#kertas'));
  }
  /** Foto bukti ukuran penuh untuk cetak (tidak lazy: semua harus siap sebelum dialog cetak). */
  function muatGambarCetak(akar) {
    const imgs = K.$$('img[data-cetak]', akar);
    if (!imgs.length) return;
    const st = K.$('#ck-status'), btn = K.$('#ck-cetak');
    let n = 0, i = 0;
    btn.disabled = true;
    const tandai = () => { st.textContent = n < imgs.length ? 'Memuat foto bukti ' + n + '/' + imgs.length + '…' : 'Semua foto siap. Pilih "Simpan sebagai PDF" di dialog cetak.'; if (n >= imgs.length) btn.disabled = false; };
    tandai();
    const jalan = async () => {
      while (i < imgs.length) {
        const img = imgs[i++];
        try { img.src = await K.berkas(img.getAttribute('data-cetak'), false); } catch (e) { img.alt = 'Foto gagal dimuat'; }
        n++; tandai();
      }
    };
    jalan(); jalan(); jalan();
  }
  const kop = pt => {
    const p = pt || {};
    return '<div class="kop">' + (p.logo && /^https:\/\//.test(p.logo) ? '<img src="' + esc(p.logo) + '" alt="">' : '<div style="width:54px;height:54px;border:2px solid #000;border-radius:8px;display:grid;place-items:center;font-weight:800;font-size:14px">' + esc(p.kode || 'SG') + '</div>') +
      '<div style="flex:1"><b>' + esc(p.nama || K.CFG.NAMA_GRUP || 'PT. Sarana Group') + '</b><small>' + esc(p.alamat || (K.CFG.NAMA_GRUP || 'PT. Sarana Group')) + '</small></div></div>';
  };
  const kaki = teks => '<div class="foot">' + esc(teks || 'Dokumen ditandatangani elektronik dengan TTD QR. Pindai QR untuk memeriksa keaslian di server.') + ' Dicetak ' + esc(new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })) + ' oleh ' + esc(K.saya().nama || K.s.email) + '.</div>';
  const rpP = n => K.rp(n, false);
  /** Kotak TTD 6 kolom. ttdPeran: { PERAN: ttd }, ket: { PERAN: teks bila tidak perlu } */
  function kotakTtd(ttdPeran, ket) {
    return '<div class="ttd">' + KOTAK.map(b => {
      const t = ttdPeran[b.peran];
      let isi;
      if (t) isi = K.qrSvg(K.urlVerifikasi(t)) + '<div class="nm">' + esc(t.nama || '') + '</div>' + (t.atasNama ? '<div class="na">a.n. ' + esc(K.PERAN_NAMA[t.atasNama]) + '</div>' : '') + '<div>' + esc(K.tglJam(t.waktu)) + '</div><div style="font-family:monospace;font-size:7.5px">' + esc(t.id) + '</div>';
      else if (ket && ket[b.peran]) isi = '<div class="na" style="padding:0 4px">' + esc(ket[b.peran]) + '</div>';
      else if (b.peran === 'KASIR') isi = '<div style="flex:1"></div><div class="na" style="font-size:7.5px">tanda tangan basah</div>';
      else isi = '<div class="na">Belum ditandatangani</div>';
      return '<div><div class="h">' + b.h + '</div><div class="b">' + isi + '</div><div class="f2">' + b.f + '</div></div>';
    }).join('') + '</div>';
  }
  /** TTD terakhir per peran (keputusan setuju/dibuat/diketahui) untuk satu jenis dokumen & putaran. */
  function ttdPerPeran(daftar, putaran) {
    const out = {};
    (daftar || []).filter(t => (!putaran || t.putaran === putaran) && ['REVISI', 'TOLAK'].indexOf(t.keputusan) === -1).forEach(t => { out[t.peran] = t; });
    return out;
  }
  const muatDetail = (no, lanjut) => {
    const masih = K.penjaga();
    pasangCetak({ judul: 'Menyiapkan dokumen…', kembali: K.urlKasbon(no), html: '<div class="paper"><div class="sk" style="height:240mm"></div></div>' });
    (K.s.detail[no] ? Promise.resolve(K.s.detail[no]) : K.ambilDetail(no)).then(d => { if (masih()) lanjut(d); }).catch(e => masih() && pasangCetak({ judul: 'Gagal memuat', kembali: K.urlKasbon(no), html: '<div class="paper"><p>' + esc(e.message) + '</p></div>' }));
  };
  const kepalaDok = (d, baris2) => {
    const k = d.kasbon, prj = K.ix.proyek[k.prj] || {};
    const kiri = [['Kode Proyek', k.prj || '— (non-proyek)'], [k.prj ? 'Nama Proyek' : 'Nama Kegiatan', k.prj ? (prj.namaProyek || k.pek) : k.pek], ['Perusahaan', d.perusahaan.nama || k.pt], ['Pemohon', k.nmPem]];
    const kanan = [['No. Dokumen', k.no], ['Tgl Diajukan', k.tgl ? K.tgl(k.tgl) : '-'], [k.jenis === 'PROYEK' ? 'Periode Anggaran' : 'Tgl Pelaksanaan', k.jenis === 'PROYEK' ? K.bulan((k.mulai || '').slice(0, 7)) : K.tgl(k.mulai) + ' s.d. ' + K.tgl(k.selesai)]].concat(baris2 || []);
    const sel = r => '<td class="k">' + esc(r[0]) + '</td><td class="s">:</td><td>' + esc(r[1]) + '</td>';
    let h = '<table class="hdr"><tbody>';
    for (let i = 0; i < Math.max(kiri.length, kanan.length); i++) h += '<tr>' + (kiri[i] ? sel(kiri[i]) : '<td colspan="3"></td>') + (kanan[i] ? sel(kanan[i]) : '<td colspan="3"></td>') + '</tr>';
    return h + '</tbody></table>';
  };
  /** Baris akun dikelompokkan per kelompok COA dengan baris judul kelompok. */
  function barisBerkelompok(akun, sel, nKol) {
    let g0 = '', no = 0;
    return akun.map(a => {
      const g = K.kelompok(a.kodeAkun);
      let h = '';
      if (g !== g0) { g0 = g; h = '<tr class="j"><td></td><td colspan="' + (nKol - 1) + '">' + esc(g + '  ' + (K.namaAkun(g) !== g ? K.namaAkun(g) : (K.NAMA_KEL[g] || ''))) + '</td></tr>'; }
      no++;
      return h + sel(a, no);
    }).join('');
  }

  /* ======================= FORM PENGAJUAN ======================= */
  K.rute('cetak/pengajuan/:no', p => muatDetail(p.no, d => {
    const k = d.kasbon;
    const ttd = ttdPerPeran(d.ttd.filter(t => t.jenis === 'KASBON'), k.put);
    const ambang = K.pengaturan('AMBANG_DIRUT');
    const ketTtd = { DIRUT: k.jalur === 'DIREKSI' ? '' : 'Tidak diperlukan (≤ ' + K.rp(ambang) + ')' };
    const tabel = '<table class="f"><thead><tr><th style="width:7mm">No</th><th style="width:20mm">Kode Akun</th><th>Nama Akun / Uraian</th><th style="width:27mm">Pengajuan</th><th style="width:27mm">Disetujui</th><th style="width:40mm">Keterangan</th></tr></thead><tbody>' +
      barisBerkelompok(d.akun, (a, no) => '<tr><td style="text-align:center">' + no + '</td><td>' + esc(a.kodeAkun) + '</td><td>' + esc(a.namaAkun) + '</td><td class="rp">' + rpP(a.pengajuan) + '</td><td class="rp">' + rpP(a.disetujui) + '</td><td style="font-size:8.5px">' + esc(a.keterangan || '') + '</td></tr>', 6) +
      '<tr class="t"><td colspan="3" style="text-align:right">JUMLAH</td><td class="rp">' + rpP(k.aju) + '</td><td class="rp">' + rpP(k.setuju) + '</td><td></td></tr></tbody></table>' +
      '<p style="margin:6px 0 0"><b>Terbilang:</b> <i>' + esc(K.terbilang(k.setuju || k.aju)) + '</i></p>' + (k.cat ? '<p style="margin:4px 0 0"><b>Catatan:</b> ' + esc(k.cat) + '</p>' : '');
    const lampiran = '<div class="pb"></div>' + kop(d.perusahaan) + '<h2>LAMPIRAN — RINCIAN ANALISA BIAYA</h2><p style="margin:0 0 6px">No. Kasbon <b>' + esc(k.no) + '</b> · ' + esc(k.pek) + '</p>' +
      d.akun.map(a => '<table class="f" style="margin-bottom:5mm"><thead><tr><th colspan="7" style="text-align:left">' + esc(a.kodeAkun + ' — ' + a.namaAkun) + '</th></tr><tr><th>Uraian</th><th style="width:14mm">Vol 1</th><th style="width:14mm">Sat</th><th style="width:14mm">Vol 2</th><th style="width:14mm">Sat</th><th style="width:26mm">Harga Satuan</th><th style="width:28mm">Jumlah</th></tr></thead><tbody>' +
        a.rincian.map(r => '<tr><td>' + esc(r.uraian) + '</td><td class="rp">' + K.fmtAngka(r.vol1) + '</td><td>' + esc(r.sat1 || '') + '</td><td class="rp">' + K.fmtAngka(r.vol2) + '</td><td>' + esc(r.sat2 || '') + '</td><td class="rp">' + rpP(r.harga) + '</td><td class="rp">' + rpP(r.jumlah) + '</td></tr>').join('') +
        '<tr class="t"><td colspan="6" style="text-align:right">Subtotal (diajukan)</td><td class="rp">' + rpP(a.pengajuan) + '</td></tr>' + (a.disetujui !== a.pengajuan ? '<tr class="j"><td colspan="6" style="text-align:right">Disetujui setelah koreksi</td><td class="rp">' + rpP(a.disetujui) + '</td></tr>' : '') + '</tbody></table>').join('') + kaki('Rumus: Jumlah = Vol 1 × Vol 2 × Harga Satuan.');
    pasangCetak({
      judul: 'Form Pengajuan ' + k.no, kembali: K.urlKasbon(k.no), namaBerkas: 'Pengajuan ' + k.no.replace(/\//g, '-'),
      opsi: '<label class="row nowrap small bold" style="gap:6px"><input type="checkbox" id="ck-lamp" checked> Lampiran rincian</label>',
      html: '<div class="paper">' + kop(d.perusahaan) + '<h2>KASBON ANGGARAN — PENGAJUAN</h2>' + kepalaDok(d, [['Jalur', k.jalur === 'DIREKSI' ? 'Persetujuan Direksi (> ' + K.rp(ambang) + ')' : 'Reguler'], ['Jatuh Tempo Lap.', k.tempo ? K.tgl(k.tempo) : '-']]) + tabel + kotakTtd(ttd, ketTtd) + kaki() + '<div id="lamp">' + lampiran + '</div></div>',
      init: el => { K.$('#ck-lamp').addEventListener('change', e => { K.$('#lamp', el).hidden = !e.target.checked; }); }
    });
  }));

  /* ======================= FORM REALISASI ======================= */
  K.rute('cetak/realisasi/:no', p => muatDetail(p.no, d => {
    const k = d.kasbon, L = d.laporan;
    const R = K.rekapRealisasi(d);
    const draf = !L || L.status === 'REVISI';
    const akun = R.akun.map(a => { const la = L && L.akun.find(x => x.kodeAkun === a.kodeAkun); const ak = d.akun.find(x => x.kodeAkun === a.kodeAkun); return Object.assign({}, a, { pengajuan: ak ? ak.pengajuan : 0, penjelasan: la ? la.penjelasan : '' }); });
    const realisasi = L && !draf ? L.realisasi : R.total;
    const diterima = L && L.diterima !== null && !draf ? L.diterima : null;
    const netto = k.cair - (diterima !== null ? diterima : realisasi);
    const ttd = L && !draf ? ttdPerPeran(L.ttd, L.putaran) : {};
    const ketTtd = { DIRUT: 'Tidak diperlukan (laporan realisasi)' };
    if (L && L.status === 'SELESAI' && L.netto === 0) ketTtd.KASIR = 'Tidak diperlukan (tanpa selisih)';
    const tabel = '<table class="f"><thead><tr><th style="width:7mm">No</th><th style="width:19mm">Kode Akun</th><th>Nama Akun</th><th style="width:23mm">Pengajuan</th><th style="width:23mm">Disetujui</th><th style="width:23mm">Realisasi</th><th style="width:22mm">Selisih</th><th style="width:34mm">Keterangan</th></tr></thead><tbody>' +
      barisBerkelompok(akun, (a, no) => '<tr><td style="text-align:center">' + no + '</td><td>' + esc(a.kodeAkun) + '</td><td>' + esc(a.namaAkun) + (a.tanpaPengajuan ? ' <i>(tanpa pengajuan)</i>' : '') + '</td><td class="rp">' + rpP(a.pengajuan) + '</td><td class="rp">' + rpP(a.disetujui) + '</td><td class="rp">' + rpP(a.realisasi) + '</td><td class="rp">' + (a.selisih < 0 ? '(' + rpP(-a.selisih) + ')' : rpP(a.selisih)) + '</td><td style="font-size:8.5px">' + esc(a.penjelasan || '') + '</td></tr>', 8) +
      '<tr class="t"><td colspan="3" style="text-align:right">JUMLAH</td><td class="rp">' + rpP(k.aju) + '</td><td class="rp">' + rpP(k.setuju) + '</td><td class="rp">' + rpP(R.total) + '</td><td class="rp">' + rpP(k.setuju - R.total) + '</td><td></td></tr></tbody></table>' +
      '<table class="f" style="margin-top:6px;width:60%;margin-left:auto"><tbody><tr><td>Total dana dicairkan</td><td class="rp">' + rpP(k.cair) + '</td></tr><tr><td>Total realisasi dilaporkan</td><td class="rp">' + rpP(realisasi) + '</td></tr>' +
      (diterima !== null ? '<tr><td>Realisasi diterima (setelah verifikasi nota kontan)</td><td class="rp">' + rpP(diterima) + '</td></tr>' : '') +
      '<tr class="t"><td>' + (netto > 0 ? 'SISA DIKEMBALIKAN KE KASIR' : netto < 0 ? 'KEKURANGAN DIBAYAR KASIR' : 'SELISIH') + '</td><td class="rp">' + rpP(Math.abs(netto)) + '</td></tr></tbody></table>';
    const rekapBukti = '<div class="pb"></div>' + kop(d.perusahaan) + '<h2>LAMPIRAN 1 — REKAP BUKTI PENGELUARAN PER AKUN</h2><p style="margin:0 0 6px">No. Kasbon <b>' + esc(k.no) + '</b>' + (L ? ' · No. Laporan <b>' + esc(L.no) + '</b>' : '') + '</p>' +
      '<table class="f"><thead><tr><th style="width:8mm">No</th><th style="width:20mm">Tanggal</th><th>Uraian</th><th style="width:38mm">No. Nota / Nota Kontan</th><th style="width:12mm">Foto</th><th style="width:26mm">Jumlah</th></tr></thead><tbody>' +
      (() => { let n = 0; return akun.filter(a => a.entri.length).map(a => '<tr class="j"><td colspan="6">' + esc(a.kodeAkun + ' — ' + a.namaAkun) + '</td></tr>' + a.entri.map(e => { n++; return '<tr><td style="text-align:center">' + n + '</td><td>' + esc(K.tgl(e.tgl)) + '</td><td>' + esc(e.uraian) + '</td><td>' + esc(e.nk ? e.nk.no + ' (NK' + (e.nk.status !== 'MENUNGGU' ? ': ' + e.nk.status.toLowerCase() : '') + ')' : (e.noNota || '-')) + '</td><td style="text-align:center">' + e.bukti.length + '</td><td class="rp">' + rpP(e.nominal) + '</td></tr>'; }).join('') + '<tr class="t"><td colspan="5" style="text-align:right">Subtotal ' + esc(a.kodeAkun) + '</td><td class="rp">' + rpP(a.realisasi) + '</td></tr>').join(''); })() +
      '<tr class="t"><td colspan="5" style="text-align:right">TOTAL REALISASI</td><td class="rp">' + rpP(R.total) + '</td></tr></tbody></table>' + kaki('Nota Kontan Pengganti (NK) dibuat oleh aplikasi untuk belanja tanpa nota dan diverifikasi Cost Control.');
    let nFoto = 0;
    const lampFoto = '<div class="pb"></div>' + kop(d.perusahaan) + '<h2>LAMPIRAN 2 — BUKTI DOKUMEN PER AKUN</h2>' +
      akun.filter(a => a.entri.length).map(a => '<div class="grp-h">' + esc(a.kodeAkun + ' — ' + a.namaAkun) + ' · ' + a.entri.length + ' nota · Rp ' + rpP(a.realisasi) + '</div><div class="foto-grid">' +
        a.entri.map((e, i) => e.bukti.map((id, j) => { nFoto++; return '<figure><img data-cetak="' + esc(id) + '" alt=""><figcaption><b>#' + (i + 1) + (e.bukti.length > 1 ? '.' + (j + 1) : '') + '</b> · ' + esc(K.tgl(e.tgl)) + ' · ' + esc(e.uraian) + ' · Rp ' + rpP(e.nominal) + (e.nk ? ' · ' + esc(e.nk.no) : e.noNota ? ' · ' + esc(e.noNota) : '') + '</figcaption></figure>'; }).join('')).join('') + '</div>').join('');
    pasangCetak({
      judul: 'Form Realisasi ' + k.no, kembali: K.urlKasbon(k.no), namaBerkas: 'Realisasi ' + k.no.replace(/\//g, '-'),
      opsi: '<label class="row nowrap small bold" style="gap:6px"><input type="checkbox" id="ck-rekap" checked> Rekap bukti</label><label class="row nowrap small bold" style="gap:6px"><input type="checkbox" id="ck-foto" checked> Foto (' + nFoto + ')</label>',
      html: '<div class="paper">' + kop(d.perusahaan) + '<h2>KASBON ANGGARAN — REALISASI' + (draf ? ' (DRAF)' : '') + '</h2>' + kepalaDok(d, [['No. Laporan', L ? L.no : '(belum dikirim)'], ['Tgl Lapor', L && L.tgl ? K.tgl(L.tgl) : '-'], ['Tgl Cair', k.tglCair ? K.tgl(k.tglCair) : '-']]) +
        (draf ? '<p style="border:1px dashed #000;padding:4px 6px;margin:0 0 6px;font-weight:700">DRAF — laporan belum dikirim/ditandatangani. Angka dapat berubah.</p>' : '') + tabel + kotakTtd(ttd, ketTtd) + kaki() +
        '<div id="lamp-rekap">' + rekapBukti + '</div><div id="lamp-foto">' + (nFoto ? lampFoto : '') + '</div></div>',
      init: el => {
        K.$('#ck-rekap').addEventListener('change', e => { K.$('#lamp-rekap', el).hidden = !e.target.checked; });
        K.$('#ck-foto').addEventListener('change', e => { K.$('#lamp-foto', el).hidden = !e.target.checked; });
      }
    });
  }));

  /* ======================= SLIP NOTA KONTAN PENGGANTI (½ A4) ======================= */
  K.rute('cetak/nk/:no', p => muatDetail(p.no, d => {
    const k = d.kasbon;
    const nk = d.pengeluaran.filter(e => e.nk);
    const L = d.laporan;
    const ttdL = L ? ttdPerPeran(L.ttd, L.putaran) : {};
    const slip = e => '<div class="slip">' + kop(d.perusahaan) + '<h2 style="margin:2px 0 6px">NOTA KONTAN PENGGANTI</h2>' +
      '<div style="display:grid;grid-template-columns:1fr 46mm;gap:5mm"><table class="hdr"><tbody>' +
      [['No. Nota Kontan', e.nk.no], ['Tanggal', K.tgl(e.tgl)], ['Telah terima dari', k.nmPem + ' (' + (d.perusahaan.nama || k.pt) + ')'], ['Uang sejumlah', 'Rp ' + rpP(e.nominal)], ['Terbilang', K.terbilang(e.nominal)], ['Untuk pembayaran', e.uraian], ['Akun', e.kodeAkun + ' ' + K.namaAkun(e.kodeAkun)], ['Penjual / tempat', e.nk.penjual], ['Alasan tanpa nota', (K.ALASAN_NK[e.nk.alasan] || e.nk.alasan) + ' — ' + e.nk.keterangan], ['No. Kasbon', k.no], ['Verifikasi CC', e.nk.status === 'MENUNGGU' ? 'Menunggu verifikasi' : e.nk.status === 'DITERIMA' ? 'Diterima' : 'Ditolak' + (e.nk.catatan ? ' — ' + e.nk.catatan : '')]]
        .map(r => '<tr><td class="k" style="width:30mm">' + esc(r[0]) + '</td><td class="s">:</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table>' +
      '<div>' + (e.bukti[0] ? '<img data-cetak="' + esc(e.bukti[0]) + '" alt="" style="width:46mm;height:46mm;object-fit:cover;border:1px solid #000">' : '') + '<div style="font-size:8px;text-align:center">Foto pendukung</div></div></div>' +
      '<div class="ttd" style="grid-template-columns:repeat(3,1fr)"><div><div class="h">Penerima uang / Penjual</div><div class="b">' + (e.nk.ttdPenerima ? '<img data-cetak="' + esc(e.nk.ttdPenerima) + '" alt="" style="height:20mm;max-width:100%">' : '<div style="height:20mm"></div>') + '<div class="nm">' + esc(e.nk.penjual) + '</div></div></div>' +
      '<div><div class="h">Dibuat (Pelaksana)</div><div class="b">' + (ttdL.PELAKSANA ? K.qrSvg(K.urlVerifikasi(ttdL.PELAKSANA)) : '<div style="height:20mm"></div>') + '<div class="nm">' + esc(k.nmPem) + '</div></div></div>' +
      '<div><div class="h">Diperiksa (Cost Control)</div><div class="b">' + (ttdL.COST_CONTROL ? K.qrSvg(K.urlVerifikasi(ttdL.COST_CONTROL)) + '<div class="nm">' + esc(ttdL.COST_CONTROL.nama) + '</div>' : '<div class="na">Belum diverifikasi</div>') + '</div></div></div></div>';
    pasangCetak({
      judul: 'Nota Kontan Pengganti ' + k.no, kembali: K.urlKasbon(k.no), namaBerkas: 'Nota Kontan ' + k.no.replace(/\//g, '-'),
      html: '<div class="paper">' + (nk.length ? nk.map(slip).join('') : '<p>Kasbon ini tidak memiliki nota kontan pengganti.</p>') + '</div>'
    });
  }));

  /* ======================= TANDA TERIMA (½ A4, 2 lembar) ======================= */
  const JUDUL_TT = { CAIR: 'TANDA TERIMA PENCAIRAN KASBON', SISA: 'TANDA TERIMA PENGEMBALIAN SISA KASBON', KURANG: 'TANDA TERIMA PEMBAYARAN KEKURANGAN KASBON' };
  K.rute('cetak/tt/:no/:tt', p => muatDetail(p.no, d => {
    const k = d.kasbon, noTT = p.tt;
    const c = d.pencairan.find(x => x.noTT === noTT);
    const s = c ? null : d.penyelesaian.find(x => x.noTT === noTT);
    if (!c && !s) return pasangCetak({ judul: 'Tanda terima tidak ditemukan', kembali: K.urlKasbon(k.no), html: '<div class="paper"><p>Tanda terima ' + esc(noTT) + ' tidak ada pada kasbon ' + esc(k.no) + '.</p></div>' });
    const jenis = c ? 'CAIR' : s.jenis === 'PENGEMBALIAN_SISA' ? 'SISA' : 'KURANG';
    const x = c || s;
    const t = (d.tandaTerima || {})[noTT];
    const batal = c && c.status === 'BATAL';
    const pt = d.perusahaan.nama || k.pt;
    const kasir = 'Kasir ' + pt, pengaju = k.nmPem || k.pem;
    const dari = jenis === 'SISA' ? pengaju : kasir, kepada = jenis === 'SISA' ? kasir : pengaju;
    const untuk = jenis === 'CAIR' ? 'Pencairan kasbon tahap ke-' + c.tahapKe + (c.nominal < k.setuju ? ' (nilai disetujui ' + K.rp(k.setuju) + ')' : '')
      : jenis === 'SISA' ? 'Pengembalian sisa dana kasbon (laporan ' + (s.noLaporan || '-') + ')' : 'Pembayaran kekurangan dana kasbon (laporan ' + (s.noLaporan || '-') + ')';
    const baris = [['No. Tanda Terima', noTT], ['Tanggal', K.tgl(x.tanggal)], ['Telah terima dari', dari], ['Diterima oleh', kepada], ['Terbilang', K.terbilang(x.nominal)], ['Untuk', untuk], ['No. Kasbon', k.no], [k.prj ? 'Proyek / pekerjaan' : 'Kegiatan', (k.prj ? k.prj + ' — ' : '') + k.pek], ['Metode', (x.metode || 'TUNAI') === 'TRANSFER' ? 'Transfer' : 'Tunai'] ].concat(x.catatan ? [['Catatan', x.catatan]] : []);
    const kotakBasah = (h, nama, f) => '<div><div class="h">' + h + '</div><div class="b"><div style="flex:1;min-height:20mm"></div><div class="nm">( ' + (nama ? esc(nama) : '<span style="display:inline-block;width:34mm"></span>') + ' )</div></div><div class="f2">' + f + '</div></div>';
    const qrKeu = '<div><div class="h">Disetujui &amp; dicairkan</div><div class="b">' + (t ? K.qrSvg(K.urlVerifikasi(t)) + '<div class="nm">' + esc(t.nama || '') + '</div>' + (t.atasNama ? '<div class="na">a.n. ' + esc(K.PERAN_NAMA[t.atasNama]) + '</div>' : '') + '<div>' + esc(K.tglJam(t.waktu)) + '</div>' : '<div class="na">QR tidak tersedia</div>') + '</div><div class="f2">' + esc(K.PERAN_NAMA[t ? t.peran : 'KEUANGAN']) + ' (TTD QR)</div></div>';
    const ttd = jenis === 'SISA'
      ? kotakBasah('Yang menyerahkan', pengaju, 'Pengaju kasbon') + kotakBasah('Yang menerima', '', 'Kasir') + qrKeu
      : kotakBasah('Yang menyerahkan', '', 'Kasir') + kotakBasah('Yang menerima', pengaju, 'Pengaju kasbon') + qrKeu;
    const lembar = (ket) => '<div class="slip tt' + (batal ? ' batal' : '') + '">' + kop(d.perusahaan) +
      '<div class="tt-h"><h2>' + JUDUL_TT[jenis] + '</h2><span class="tt-lb">' + esc(ket) + '</span></div>' +
      '<div class="tt-g"><table class="hdr"><tbody>' + baris.map(r => '<tr><td class="k" style="width:32mm">' + esc(r[0]) + '</td><td class="s">:</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="tt-rp"><small>Uang sejumlah</small><b>Rp ' + rpP(x.nominal) + '</b></div></div>' +
      '<div class="ttd" style="grid-template-columns:repeat(3,1fr)">' + ttd + '</div>' +
      '<div class="foot">Sah bila ditandatangani basah oleh kedua pihak saat uang diserahkan. Pindai QR untuk memastikan nomor dan nominal tanda terima ini terdaftar' + (t ? ' (ID ' + esc(t.id) + ')' : '') + '. Dicetak ' + esc(new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })) + '.</div>' +
      (batal ? '<div class="tt-batal">DIBATALKAN</div>' : '') + '</div>';
    pasangCetak({
      judul: 'Tanda Terima ' + noTT, kembali: K.urlKasbon(k.no), namaBerkas: 'Tanda Terima ' + noTT.replace(/\//g, '-'),
      ket: batal ? 'Tanda terima ini sudah DIBATALKAN Keuangan.' : 'Satu halaman A4 = 2 lembar. Gunting di garis putus-putus.',
      opsi: '<label class="row nowrap small bold" style="gap:6px"><input type="checkbox" id="ck-dua" checked> 2 lembar</label>',
      html: '<div class="paper">' + lembar(jenis === 'SISA' ? 'Lembar 1 · untuk Kasir' : 'Lembar 1 · arsip Kasir') + '<div id="lembar2">' + lembar(jenis === 'SISA' ? 'Lembar 2 · untuk pengaju' : 'Lembar 2 · untuk pengaju') + '</div></div>',
      init: el => { K.$('#ck-dua').addEventListener('change', e => { K.$('#lembar2', el).hidden = !e.target.checked; }); }
    });
  }));

  /* ======================= LAPORAN (A4 landscape) ======================= */
  K.rute('cetak/laporan/:jenis', p => {
    const jenis = K.JENIS_LAPORAN[p.jenis] ? p.jenis : 'daftar';
    const f = K.ls.get('lapf', {});
    const D = K.dataLaporan(jenis, f);
    const iPt = D.kepala.indexOf('Perusahaan');
    const sel = (v, i) => '<td class="' + (D.angka.indexOf(i) > -1 ? 'rp' : '') + '">' + (D.rp.indexOf(i) > -1 && typeof v === 'number' ? rpP(v) : (D.tanggal || []).indexOf(i) > -1 && v ? esc(K.tgl(v)) : esc(v)) + '</td>';
    let tubuh;
    if (iPt > -1 && !K.s.pt) {
      const grup = {};
      D.baris.forEach(r => { (grup[r[iPt]] = grup[r[iPt]] || []).push(r); });
      tubuh = Object.keys(grup).sort().map(g => {
        const sub = D.kepala.map((h, i) => D.rp.indexOf(i) > -1 ? grup[g].reduce((s, r) => s + (Number(r[i]) || 0), 0) : '');
        return '<tr class="j"><td colspan="' + D.kepala.length + '">' + esc(g) + '</td></tr>' + grup[g].map(r => '<tr>' + r.map(sel).join('') + '</tr>').join('') +
          '<tr class="j">' + sub.map((v, i) => i === 1 ? '<td>Subtotal (' + grup[g].length + ')</td>' : sel(v, i)).join('') + '</tr>';
      }).join('');
    } else tubuh = D.baris.map(r => '<tr>' + r.map(sel).join('') + '</tr>').join('');
    pasangCetak({
      judul: K.JENIS_LAPORAN[jenis].t, kembali: '#/laporan?jenis=' + jenis, namaBerkas: K.JENIS_LAPORAN[jenis].t + ' ' + K.hariIni(),
      html: '<div class="paper land">' + kop(K.s.pt ? K.ix.pt[K.s.pt] : null) + '<h2>' + esc(K.JENIS_LAPORAN[jenis].t.toUpperCase()) + '</h2><p style="text-align:center;margin:-6px 0 8px">' + esc(K.teksSaringan(f)) + ' · per ' + esc(K.tgl(K.hariIni())) + (D.ringkas ? ' · ' + esc(D.ringkas) : '') + '</p>' +
        '<table class="f"><thead><tr>' + D.kepala.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + (tubuh || '<tr><td colspan="' + D.kepala.length + '" style="text-align:center">Tidak ada data</td></tr>') +
        '<tr class="t">' + D.total.map(sel).join('') + '</tr></tbody></table>' + kaki('Laporan dihasilkan dari aplikasi Kasbon Anggaran Proyek.') + '</div>'
    });
  });

  /* ======================= EVALUASI ANGGARAN (A4 landscape) ======================= */
  K.rute('cetak/evaluasi/:prj', p => {
    const st = K.ls.get('eval', {});
    const e = K.hitungEvaluasi(p.prj, st.dari, st.sampai);
    const pr = K.ix.proyek[p.prj] || {};
    const tot = e.baris.reduce((s, b) => { s.rap += b.rap; s.aju += b.aju; s.setuju += b.setuju; s.real += b.real; return s; }, { rap: 0, aju: 0, setuju: 0, real: 0 });
    const pct = b => b.rap ? (Math.round(b.real / b.rap * 1000) / 10).toString().replace('.', ',') + '%' : '—';
    pasangCetak({
      judul: 'Evaluasi Anggaran ' + p.prj, kembali: '#/evaluasi', namaBerkas: 'Evaluasi Anggaran ' + p.prj,
      html: '<div class="paper land">' + kop(K.ix.pt[pr.kodePerusahaan]) + '<h2>EVALUASI ANGGARAN PROYEK</h2><table class="hdr"><tbody><tr><td class="k">Kode Proyek</td><td class="s">:</td><td>' + esc(p.prj) + '</td><td class="k">Periode</td><td class="s">:</td><td>' + esc((st.dari ? K.bulan(st.dari) : 'Awal') + ' s.d. ' + (st.sampai ? K.bulan(st.sampai) : 'kini')) + '</td></tr><tr><td class="k">Nama Proyek</td><td class="s">:</td><td>' + esc(pr.namaProyek || '') + '</td><td class="k">Jumlah kasbon</td><td class="s">:</td><td>' + e.kasbon.length + '</td></tr></tbody></table>' +
        '<table class="f"><thead><tr><th style="width:22mm">Kode Akun</th><th>Nama Akun</th><th>RAP</th><th>Diajukan</th><th>Disetujui</th><th>Realisasi</th><th>Sisa RAP</th><th style="width:18mm">% Realisasi</th><th style="width:20mm">Status</th></tr></thead><tbody>' +
        barisBerkelompok(e.baris.map(b => Object.assign({ kodeAkun: b.kode }, b)), b => '<tr><td>' + esc(b.kode) + '</td><td>' + esc(K.namaAkun(b.kode)) + '</td><td class="rp">' + rpP(b.rap) + '</td><td class="rp">' + rpP(b.aju) + '</td><td class="rp">' + rpP(b.setuju) + '</td><td class="rp">' + rpP(b.real) + '</td><td class="rp">' + (b.rap - b.real < 0 ? '(' + rpP(b.real - b.rap) + ')' : rpP(b.rap - b.real)) + '</td><td class="rp">' + pct(b) + '</td><td>' + (!b.rap ? 'Tanpa RAP' : b.pct > 100 ? '<b>OVER</b>' : b.pct >= 90 ? 'Waspada' : 'Aman') + '</td></tr>', 9).replace(/<tr class="j"><td><\/td><td colspan="8">/g, '<tr class="j"><td colspan="9">') +
        '<tr class="t"><td colspan="2" style="text-align:right">TOTAL</td><td class="rp">' + rpP(tot.rap) + '</td><td class="rp">' + rpP(tot.aju) + '</td><td class="rp">' + rpP(tot.setuju) + '</td><td class="rp">' + rpP(tot.real) + '</td><td class="rp">' + rpP(tot.rap - tot.real) + '</td><td class="rp">' + pct(tot) + '</td><td></td></tr></tbody></table>' + kaki('Status: Aman < 90%, Waspada 90–100%, OVER > 100% dari RAP.') + '</div>'
    });
  });
})();
