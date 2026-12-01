/* =========================================================================
   KASBON ANGGARAN PROYEK — analitik.js
   Saldo kasbon per pemohon + umur (aging) + pengecualian Dirut, Evaluasi Anggaran (RAP → diajukan → disetujui → realisasi),
   dan 4 laporan (Daftar Kasbon, Belum Dipertanggungjawabkan, Umur Kasbon, Rekap Nota Kontan) dengan cetak & Excel.
   Semua dihitung di peramban dari snapshot (instan, tanpa panggilan server).
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;
  const ST_DISETUJUI = ['DISETUJUI', 'CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN', 'PENYELESAIAN', 'SELESAI'];
  const ST_OUTSTANDING = ['CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN'];
  const EMBER = [{ t: '0–7 hari', a: 0, b: 7 }, { t: '8–14 hari', a: 8, b: 14 }, { t: '15–30 hari', a: 15, b: 30 }, { t: '31–60 hari', a: 31, b: 60 }, { t: '> 60 hari', a: 61, b: 1e9 }];
  K.EMBER_UMUR = EMBER;

  const umur = k => k.tglCair ? Math.max(0, K.selisihHari(k.tglCair, K.hariIni())) : 0;
  const ember = h => EMBER.findIndex(e => h >= e.a && h <= e.b);
  const realisasiKasbon = k => k.lap ? (k.lap.terima !== null && k.lap.terima !== undefined ? k.lap.terima : k.lap.real) : (k.tercatat || 0);
  const statusLapTeks = k => !k.lap ? 'Belum dikirim' : (K.STATUS_LAP[k.lap.st] || [k.lap.st])[0];

  /* ======================= SALDO KASBON ======================= */
  K.rute('saldo', function () {
    const semua = K.kasbonTerlihat();
    const aktif = semua.filter(k => ST_OUTSTANDING.indexOf(k.status) > -1 || ['DISETUJUI', 'PENYELESAIAN'].indexOf(k.status) > -1);
    const per = {};
    aktif.forEach(k => {
      const p = per[k.pem] = per[k.pem] || { email: k.pem, nama: k.nmPem || k.pem, pts: {}, k: [], setuju: 0, cair: 0, tercatat: 0, belumTransfer: 0, outstanding: 0, telat: 0, tertua: 0, ember: [0, 0, 0, 0, 0] };
      p.k.push(k); p.pts[k.pt] = true;
      p.setuju += k.setuju; p.cair += k.cair; p.tercatat += k.tercatat || 0; p.belumTransfer += Math.max(0, k.setuju - k.cair);
      if (ST_OUTSTANDING.indexOf(k.status) > -1) {
        p.outstanding += k.cair;
        const h = umur(k); p.tertua = Math.max(p.tertua, h); p.ember[ember(h)] += k.cair;
        if (K.lewatTempo(k)) p.telat++;
      }
    });
    const daftar = Object.values(per).sort((a, b) => b.telat - a.telat || b.outstanding - a.outstanding);
    const tot = daftar.reduce((s, p) => { s.out += p.outstanding; s.bt += p.belumTransfer; s.telat += p.telat; p.ember.forEach((v, i) => { s.e[i] += v; }); return s; }, { out: 0, bt: 0, telat: 0, e: [0, 0, 0, 0, 0] });
    const bolehKecuali = K.punyaPersis('DIRUT') || K.isSuper();
    const maksE = Math.max(1, ...tot.e);

    K.pasang({
      judul: 'Saldo Kasbon', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Saldo Kasbon</div><h1>Saldo Kasbon per Pemohon</h1><p>Dana yang sudah cair dan belum dipertanggungjawabkan, beserta umurnya sejak tanggal cair.</p></div><a class="btn ghost" href="#/laporan?jenis=umur">' + ic('summarize') + 'Laporan Umur</a></div>' +
        '<section class="grid g4 keep2"><div class="kpi lilac"><span class="ic">' + ic('account_balance_wallet', 'fill') + '</span><div class="lbl">Belum dipertanggungjawabkan</div><div class="val">' + K.rp(tot.out) + '</div><div class="sub">' + daftar.filter(p => p.outstanding).length + ' pemohon</div></div>' +
        '<div class="kpi rose"><span class="ic">' + ic('alarm', 'fill') + '</span><div class="lbl">Lewat jatuh tempo</div><div class="val">' + tot.telat + ' <small style="font-size:15px">kasbon</small></div><div class="sub">Pengajuan baru pemohon ini ditahan</div></div>' +
        '<div class="kpi butter"><span class="ic">' + ic('account_balance', 'fill') + '</span><div class="lbl">Belum ditransfer</div><div class="val">' + K.rp(tot.bt) + '</div><div class="sub">Disetujui, menunggu pencairan</div></div>' +
        '<div class="kpi mint"><span class="ic">' + ic('hourglass_bottom', 'fill') + '</span><div class="lbl">Umur &gt; 30 hari</div><div class="val">' + K.rp(tot.e[3] + tot.e[4]) + '</div><div class="sub">Perlu ditagih laporannya</div></div></section>' +
        '<div class="card"><div class="card-h"><div><h2>Umur Kasbon</h2><p>Sebaran saldo menurut umur sejak dana diserahkan</p></div></div><div class="grid g5" style="gap:10px">' +
        EMBER.map((e, i) => '<div class="mini" style="background:' + ['var(--mint)', 'var(--sky)', 'var(--butter)', 'var(--rose)', '#FFD0DC'][i] + '"><small>' + e.t + '</small><b>' + K.rp(tot.e[i]) + '</b><div class="bar ' + (i < 2 ? 'green' : i < 3 ? 'amber' : 'coral') + '"><i style="width:' + Math.round(tot.e[i] / maksE * 100) + '%"></i></div></div>').join('') + '</div></div>' +
        '<div class="card"><div class="card-h"><div><h2>Per pemohon</h2><p>Ketuk baris untuk melihat kasbonnya</p></div></div>' +
        (daftar.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Pemohon</th><th>Perusahaan</th><th class="rp">Disetujui</th><th class="rp">Dicairkan</th><th class="rp">Nota tercatat</th><th class="rp">Belum dipertanggungjawabkan</th><th>Umur tertua</th><th>Status</th>' + (bolehKecuali ? '<th></th>' : '') + '</tr></thead><tbody>' +
          daftar.map(p => '<tr class="klik" data-pem="' + esc(p.email) + '"><td data-l="Pemohon"><b>' + esc(p.nama) + '</b><div class="tiny muted">' + p.k.length + ' kasbon aktif</div></td><td data-l="Perusahaan">' + esc(Object.keys(p.pts).join(', ')) + '</td><td class="rp" data-l="Disetujui">' + K.rp(p.setuju) + '</td><td class="rp" data-l="Dicairkan">' + K.rp(p.cair) + '</td><td class="rp" data-l="Tercatat">' + K.rp(p.tercatat) + '</td><td class="rp" data-l="Belum dipertanggungjawabkan"><b>' + K.rp(p.outstanding) + '</b></td><td data-l="Umur">' + (p.outstanding ? p.tertua + ' hari' : '—') + '</td><td data-l="Status">' + (p.telat ? '<span class="chip c-telat">' + p.telat + ' lewat tempo</span>' : '<span class="chip c-selesai">Tertib</span>') + '</td>' +
            (bolehKecuali ? '<td>' + (p.telat ? '<button class="btn xs ghost" type="button" data-kecuali="' + esc(p.email) + '" data-nama="' + esc(p.nama) + '">' + ic('lock_open') + 'Pengecualian</button>' : '') + '</td>' : '') + '</tr>' +
            '<tr class="sub-baris" data-isi="' + esc(p.email) + '" hidden><td colspan="' + (bolehKecuali ? 9 : 8) + '"><div class="list">' + p.k.map(K.kartuKasbon).join('') + '</div></td></tr>').join('') + '</tbody></table></div>'
          : K.kosong('Tidak ada saldo', 'Semua kasbon sudah dipertanggungjawabkan.')) + '</div>',
      init: el => {
        K.on(el, 'click', 'tr[data-pem]', (e, t) => { if (e.target.closest('[data-kecuali]')) return; const x = K.$('tr[data-isi="' + t.getAttribute('data-pem') + '"]', el); x.hidden = !x.hidden; });
        K.on(el, 'click', '[data-kecuali]', (e, t) => K.bukaPengecualian(t.getAttribute('data-kecuali'), t.getAttribute('data-nama')));
      }
    });
  }, { hidup: true });

  K.bukaPengecualian = function (email, nama) {
    let hari = 3;
    return K.modal({
      judul: 'Buka pengecualian', ikon: 'lock_open', sub: esc(nama) + ' boleh mengajukan kasbon baru walau masih ada laporan lewat tempo.',
      isi: '<div class="field"><label>Berlaku selama</label><div class="seg" id="hr">' + [1, 3, 7, 14].map(h => '<button type="button" data-h="' + h + '" class="' + (h === hari ? 'on' : '') + '">' + h + ' hari</button>').join('') + '</div></div>' +
        '<div class="field"><label for="kc-al">Alasan</label><textarea id="kc-al" maxlength="300" placeholder="Mis. Kebutuhan mendesak pengecoran, laporan menyusul"></textarea></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Buka Pengecualian', ikon: 'lock_open', aksi: async (t, el) => {
          const alasan = K.$('#kc-al', el).value.trim();
          if (alasan.length < 5) { K.toast('Tulis alasan pengecualian.', 'warn'); return false; }
          const r = await K.api('kasbon.pengecualian', { email, hari, alasan }, { tulis: true });
          K.toast('Pengecualian aktif sampai ' + K.tgl(r.berlakuSampai) + '.', 'ok');
          K.sinkron(true);
          return true;
        }
      }],
      saatBuka: el => K.on(el, 'click', '[data-h]', (e, b) => { hari = +b.getAttribute('data-h'); K.$$('[data-h]', el).forEach(x => x.classList.toggle('on', x === b)); })
    });
  };

  /* ======================= EVALUASI ANGGARAN ======================= */
  /** Hitung evaluasi satu proyek: per akun RAP, diajukan, disetujui, realisasi. */
  K.hitungEvaluasi = function (prj, dari, sampai) {
    const rap = K.ix.rap[prj] || {};
    const baris = {};
    const ambil = kode => baris[kode] = baris[kode] || { kode, rap: rap[kode] || 0, aju: 0, setuju: 0, real: 0, nKasbon: 0 };
    Object.keys(rap).forEach(ambil);
    const kas = ((K.s.snap && K.s.snap.kasbon) || []).filter(k => k.prj === prj && ['DRAF', 'DITOLAK', 'DIBATALKAN', 'REVISI'].indexOf(k.status) === -1 &&
      (!dari || (k.mulai || '').slice(0, 7) >= dari) && (!sampai || (k.mulai || '').slice(0, 7) <= sampai));
    kas.forEach(k => {
      const disetujui = ST_DISETUJUI.indexOf(k.status) > -1;
      (K.ix.akun[k.no] || []).forEach(a => { const b = ambil(a.kode); b.aju += a.aju; if (disetujui) b.setuju += a.setuju; b.nKasbon++; });
      const r = K.ix.real[k.no] || {};
      const diverifikasi = k.lap && k.lap.terima !== null && k.lap.terima !== undefined;
      Object.keys(r).forEach(kode => { ambil(kode).real += r[kode].total - (diverifikasi ? r[kode].tolak : 0); });
    });
    const arr = Object.values(baris).sort((a, b) => K.bandingKode(a.kode, b.kode));
    arr.forEach(b => { b.pct = b.rap ? b.real / b.rap * 100 : (b.real ? Infinity : 0); b.pctSetuju = b.rap ? b.setuju / b.rap * 100 : (b.setuju ? Infinity : 0); });
    return { baris: arr, kasbon: kas };
  };
  const warnaPct = p => p > 100 ? 'coral' : p >= 90 ? 'amber' : 'green';
  const chipPct = (p, rap) => !rap ? '<span class="chip c-tolak">Tanpa RAP</span>' : p > 100 ? '<span class="chip c-tolak">Over ' + Math.round(p) + '%</span>' : p >= 90 ? '<span class="chip c-tunggu">Waspada ' + Math.round(p) + '%</span>' : '<span class="chip c-selesai">Aman ' + Math.round(p) + '%</span>';
  const pctTeks = p => isFinite(p) ? (Math.round(p * 10) / 10).toString().replace('.', ',') + '%' : '—';

  K.rute('evaluasi', function () {
    const proyekRap = Object.keys(K.ix.rap).filter(p => !K.s.pt || (K.ix.proyek[p] && K.ix.proyek[p].kodePerusahaan === K.s.pt)).sort();
    const st = K.ls.get('eval', { prj: '', dari: '', sampai: '' });
    const q = K.query();
    if (q.prj) st.prj = q.prj;
    if (st.prj && proyekRap.indexOf(st.prj) === -1) st.prj = '';
    if (!K.bolehRap()) { K.pasang({ judul: 'Evaluasi Anggaran', kembali: '#/', html: '<div class="card">' + K.kosong('Tidak ada akses', 'Evaluasi anggaran tersedia untuk Kabag, Cost Control, Direktur Utama, dan Keuangan.') + '</div>' }); return; }

    // ringkasan semua proyek
    const ringkas = proyekRap.map(p => {
      const e = K.hitungEvaluasi(p, st.dari, st.sampai);
      const t = e.baris.reduce((s, b) => { s.rap += b.rap; s.setuju += b.setuju; s.real += b.real; if (b.rap && b.real > b.rap) s.over++; if (!b.rap && b.real) s.tanpa++; return s; }, { rap: 0, setuju: 0, real: 0, over: 0, tanpa: 0 });
      t.prj = p; t.pct = t.rap ? t.real / t.rap * 100 : 0; t.n = e.kasbon.length;
      return t;
    });

    let detail = '';
    if (st.prj) {
      const e = K.hitungEvaluasi(st.prj, st.dari, st.sampai);
      const p = K.ix.proyek[st.prj] || {};
      const tot = e.baris.reduce((s, b) => { s.rap += b.rap; s.aju += b.aju; s.setuju += b.setuju; s.real += b.real; return s; }, { rap: 0, aju: 0, setuju: 0, real: 0 });
      const kel = {};
      e.baris.forEach(b => { const g = K.kelompok(b.kode); kel[g] = kel[g] || [0, 0, 0]; kel[g][0] += b.rap; kel[g][1] += b.setuju; kel[g][2] += b.real; });
      const dataGrafik = Object.keys(kel).sort(K.bandingKode).map(g => { const v = kel[g], over = v[0] && v[2] > v[0]; return { label: g.slice(0, 4), sub: K.NAMA_KEL[g] || '', nilai: v, tanda: over ? 'Over ' + Math.round(v[2] / v[0] * 100) + '%' : '', warna: over ? [null, null, '#F05A86'] : null }; });
      let kelSaatIni = '';
      detail = '<div class="card"><div class="card-h"><div><h2>' + esc(st.prj + ' · ' + (p.namaProyek || '')) + '</h2><p>' + esc(K.namaPt(p.kodePerusahaan)) + (p.lokasi ? ' · ' + esc(p.lokasi) : '') + ' · ' + e.kasbon.length + ' kasbon' + (st.dari || st.sampai ? ' · periode ' + esc((st.dari ? K.bulan(st.dari) : 'awal') + ' – ' + (st.sampai ? K.bulan(st.sampai) : 'kini')) : '') + '</p></div><div class="row"><button class="btn sm ghost" type="button" id="ev-xlsx">' + ic('table_view') + 'Excel</button><a class="btn sm ghost" href="#/cetak/evaluasi/' + encodeURIComponent(st.prj) + '">' + ic('print') + 'Cetak</a></div></div>' +
        '<div class="grid g4 keep2" style="margin-bottom:16px"><div class="mini" style="background:var(--lilac)"><small>Plafon RAP</small><b>' + K.rp(tot.rap) + '</b></div><div class="mini" style="background:var(--sky)"><small>Kasbon diajukan</small><b>' + K.rp(tot.aju) + '</b><span>' + pctTeks(tot.rap ? tot.aju / tot.rap * 100 : 0) + ' dari RAP</span></div><div class="mini" style="background:var(--butter)"><small>Kasbon disetujui</small><b>' + K.rp(tot.setuju) + '</b><span>' + pctTeks(tot.rap ? tot.setuju / tot.rap * 100 : 0) + ' dari RAP</span></div><div class="mini" style="background:' + (tot.rap && tot.real > tot.rap ? 'var(--rose)' : 'var(--mint)') + '"><small>Realisasi</small><b>' + K.rp(tot.real) + '</b><div class="bar ' + warnaPct(tot.rap ? tot.real / tot.rap * 100 : 0) + '"><i style="width:' + Math.min(100, tot.rap ? tot.real / tot.rap * 100 : 0) + '%"></i></div><span>Sisa RAP ' + K.rp(tot.rap - tot.real) + '</span></div></div>' +
        (dataGrafik.length ? K.grafikBatang(dataGrafik, [{ nama: 'Plafon RAP', warna: '#E4DEFF' }, { nama: 'Disetujui', warna: '#4F8CF7' }, { nama: 'Realisasi', warna: '#2FBF83' }], { label: 'Evaluasi per kelompok akun', lebar: 1060, tinggi: 280 }) + '<div class="legend" style="margin:10px 0 16px"><span><i style="background:#E4DEFF"></i>Plafon RAP</span><span><i style="background:#4F8CF7"></i>Disetujui</span><span><i style="background:#2FBF83"></i>Realisasi</span><span><i style="background:#F05A86"></i>Over RAP</span></div>' : '') +
        '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Akun</th><th class="rp">RAP</th><th class="rp">Diajukan</th><th class="rp">Disetujui</th><th class="rp">Realisasi</th><th class="rp">Sisa RAP</th><th style="min-width:150px">Pemakaian</th><th>Status</th></tr></thead><tbody>' +
        e.baris.map(b => {
          const g = K.kelompok(b.kode);
          let h = '';
          if (g !== kelSaatIni) { kelSaatIni = g; const k = kel[g]; h = '<tr class="grp"><td colspan="8">' + esc(g + ' · ' + (K.namaAkun(g) !== g ? K.namaAkun(g) : (K.NAMA_KEL[g] || ''))) + ' <span class="muted" style="font-weight:600">· RAP ' + K.rp(k[0]) + ' · realisasi ' + K.rp(k[2]) + '</span></td></tr>'; }
          return h + '<tr class="' + (b.rap && b.real > b.rap ? 'over' : '') + '"><td data-l="Akun"><span class="mono bold">' + esc(b.kode) + '</span> ' + esc(K.namaAkun(b.kode)) + '</td><td class="rp" data-l="RAP">' + K.rp(b.rap) + '</td><td class="rp" data-l="Diajukan">' + K.rp(b.aju) + '</td><td class="rp" data-l="Disetujui">' + K.rp(b.setuju) + '</td><td class="rp" data-l="Realisasi"><b>' + K.rp(b.real) + '</b></td><td class="rp" data-l="Sisa RAP" style="color:' + (b.rap - b.real < 0 ? 'var(--coral-ink)' : '') + '">' + K.rp(b.rap - b.real) + '</td>' +
            '<td data-l="Pemakaian"><div class="bar ' + warnaPct(b.pct) + '"><i style="width:' + Math.min(100, isFinite(b.pct) ? b.pct : 100) + '%"></i></div><div class="tiny muted">' + pctTeks(b.pct) + ' realisasi · ' + pctTeks(b.pctSetuju) + ' disetujui</div></td><td data-l="Status">' + chipPct(b.pct, b.rap) + '</td></tr>';
        }).join('') + '<tr class="tot"><td>Total</td><td class="rp">' + K.rp(tot.rap) + '</td><td class="rp">' + K.rp(tot.aju) + '</td><td class="rp">' + K.rp(tot.setuju) + '</td><td class="rp">' + K.rp(tot.real) + '</td><td class="rp">' + K.rp(tot.rap - tot.real) + '</td><td colspan="2">' + pctTeks(tot.rap ? tot.real / tot.rap * 100 : 0) + '</td></tr></tbody></table></div>' +
        '<div class="legend" style="margin-top:12px"><span><i style="background:#2FBF83"></i>&lt; 90% aman</span><span><i style="background:#F5B83D"></i>90–100% waspada</span><span><i style="background:#F05A86"></i>&gt; 100% melewati RAP</span></div></div>';
      K.saatIni._eval = { prj: st.prj, e, tot, p };
    }

    K.pasang({
      judul: 'Evaluasi Anggaran', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Evaluasi</div><h1>Evaluasi Anggaran</h1><p>Bandingkan plafon RAP dengan kasbon diajukan, disetujui, dan realisasinya per akun COA untuk menemukan pembengkakan biaya.</p></div></div>' +
        '<div class="card"><div class="row"><select id="ev-prj" class="inp" style="flex:2;min-width:220px;border-radius:999px"><option value="">Semua proyek (ringkasan)</option>' + proyekRap.map(p => '<option value="' + esc(p) + '"' + (p === st.prj ? ' selected' : '') + '>' + esc(p + ' · ' + ((K.ix.proyek[p] || {}).namaProyek || '')) + '</option>').join('') + '</select>' +
        '<label class="row nowrap small bold" style="gap:6px">Dari <input id="ev-dari" type="month" class="inp" style="width:auto;border-radius:999px" value="' + esc(st.dari) + '"></label><label class="row nowrap small bold" style="gap:6px">Sampai <input id="ev-sampai" type="month" class="inp" style="width:auto;border-radius:999px" value="' + esc(st.sampai) + '"></label></div></div>' +
        (proyekRap.length ? '' : '<div class="card">' + K.kosong('Belum ada RAP', 'Admin perlu mengisi RAP proyek di Master Data agar evaluasi bisa dihitung.') + '</div>') +
        (!st.prj && proyekRap.length ? '<div class="card"><div class="card-h"><div><h2>Ringkasan per proyek</h2><p>Ketuk proyek untuk melihat rincian per akun</p></div></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Proyek</th><th class="rp">RAP</th><th class="rp">Disetujui</th><th class="rp">Realisasi</th><th style="min-width:150px">Pemakaian</th><th>Akun over</th></tr></thead><tbody>' +
          ringkas.map(t => '<tr class="klik" data-prj="' + esc(t.prj) + '"><td data-l="Proyek"><b class="mono">' + esc(t.prj) + '</b><div class="small muted">' + esc((K.ix.proyek[t.prj] || {}).namaProyek || '') + ' · ' + t.n + ' kasbon</div></td><td class="rp" data-l="RAP">' + K.rp(t.rap) + '</td><td class="rp" data-l="Disetujui">' + K.rp(t.setuju) + '</td><td class="rp" data-l="Realisasi">' + K.rp(t.real) + '</td><td data-l="Pemakaian"><div class="bar ' + warnaPct(t.pct) + '"><i style="width:' + Math.min(100, t.pct) + '%"></i></div><div class="tiny muted">' + pctTeks(t.pct) + '</div></td><td data-l="Akun over">' + (t.over ? '<span class="chip c-tolak">' + t.over + ' akun</span>' : '<span class="chip c-selesai">Tidak ada</span>') + (t.tanpa ? ' <span class="chip c-tunggu">' + t.tanpa + ' tanpa RAP</span>' : '') + '</td></tr>').join('') + '</tbody></table></div></div>' : '') + detail,
      init: el => {
        const simpan = () => { K.ls.set('eval', st); K.tampilkan(); };
        K.$('#ev-prj', el).addEventListener('change', e => { st.prj = e.target.value; simpan(); });
        K.$('#ev-dari', el).addEventListener('change', e => { st.dari = e.target.value; simpan(); });
        K.$('#ev-sampai', el).addEventListener('change', e => { st.sampai = e.target.value; simpan(); });
        K.on(el, 'click', 'tr[data-prj]', (e, t) => { st.prj = t.getAttribute('data-prj'); simpan(); });
        const bx = K.$('#ev-xlsx', el);
        if (bx) bx.addEventListener('click', () => {
          const E = K.saatIni._eval;
          window.unduhXlsx('Evaluasi Anggaran ' + E.prj, {
            sheet: 'Evaluasi ' + E.prj, judul: ['EVALUASI ANGGARAN PROYEK', E.prj + ' · ' + (E.p.namaProyek || '') + ' · ' + K.namaPt(E.p.kodePerusahaan), 'Dicetak ' + K.tgl(K.hariIni())],
            kepala: ['Kode Akun', 'Nama Akun', 'RAP', 'Diajukan', 'Disetujui', 'Realisasi', 'Sisa RAP', '% Realisasi', 'Status'],
            baris: E.e.baris.map(b => [b.kode, K.namaAkun(b.kode), b.rap, b.aju, b.setuju, b.real, b.rap - b.real, isFinite(b.pct) ? Math.round(b.pct * 10) / 10 : '', !b.rap ? 'Tanpa RAP' : b.pct > 100 ? 'Over' : b.pct >= 90 ? 'Waspada' : 'Aman']),
            total: ['', 'Total', E.tot.rap, E.tot.aju, E.tot.setuju, E.tot.real, E.tot.rap - E.tot.real, E.tot.rap ? Math.round(E.tot.real / E.tot.rap * 1000) / 10 : '', ''],
            lebar: [12, 40, 15, 15, 15, 15, 15, 11, 11], angka: [2, 3, 4, 5, 6]
          });
        });
      }
    });
  }, { hidup: true });

  /* ======================= LAPORAN (4 jenis) ======================= */
  const JENIS = {
    daftar: { t: 'Daftar Kasbon', ic: 'list_alt', sub: 'Semua kasbon dengan pemohon, perusahaan, dan pekerjaannya' },
    belum: { t: 'Belum Dipertanggungjawabkan', ic: 'pending_actions', sub: 'Dana sudah cair, laporan realisasi belum diterima Keuangan' },
    umur: { t: 'Umur Kasbon', ic: 'hourglass_bottom', sub: 'Saldo belum dipertanggungjawabkan menurut umur sejak tanggal cair' },
    nk: { t: 'Rekap Nota Kontan', ic: 'edit_document', sub: 'Nota Kontan Pengganti beserta alasan dan hasil verifikasi Cost Control' }
  };
  K.JENIS_LAPORAN = JENIS;

  /** Bangun data laporan sesuai saringan. Mengembalikan { kepala, baris (nilai mentah), total, angka, lebar, ringkas }. */
  K.dataLaporan = function (jenis, f) {
    f = f || {};
    const semua = K.kasbonTerlihat().filter(k => (!f.prj || (f.prj === '_NP' ? k.jenis === 'NONPROYEK' : k.prj === f.prj)) && (!f.pem || k.pem === f.pem));
    const dlmPeriode = tgl => (!f.dari || (tgl || '').slice(0, 7) >= f.dari) && (!f.sampai || (tgl || '').slice(0, 7) <= f.sampai);
    const pek = k => (k.prj ? k.prj + ' – ' : '') + k.pek;
    if (jenis === 'daftar') {
      const rows = semua.filter(k => k.status !== 'DRAF' && dlmPeriode(k.tgl) && (!f.st || f.st === k.status)).sort((a, b) => (a.tgl || '').localeCompare(b.tgl || '') || a.no.localeCompare(b.no));
      const t = rows.reduce((s, k) => { s[0] += k.aju; s[1] += k.setuju; s[2] += k.cair; s[3] += realisasiKasbon(k); return s; }, [0, 0, 0, 0]);
      return {
        kepala: ['No', 'No. Kasbon', 'Tgl Diajukan', 'Pemohon', 'Perusahaan', 'Pekerjaan / Proyek', 'Jenis', 'Diajukan', 'Disetujui', 'Dicairkan', 'Realisasi', 'Status'],
        baris: rows.map((k, i) => [i + 1, k.no, k.tgl, k.nmPem, K.namaPt(k.pt), pek(k), k.jenis === 'PROYEK' ? 'Proyek' : 'Non-proyek', k.aju, k.setuju, k.cair, realisasiKasbon(k), (K.STATUS[k.status] || [k.status])[0]]),
        total: ['', 'Total ' + rows.length + ' kasbon', '', '', '', '', '', t[0], t[1], t[2], t[3], ''], angka: [7, 8, 9, 10], rp: [7, 8, 9, 10], tanggal: [2],
        lebar: [5, 26, 12, 22, 30, 36, 11, 14, 14, 14, 14, 18]
      };
    }
    if (jenis === 'belum') {
      const rows = semua.filter(k => ST_OUTSTANDING.indexOf(k.status) > -1 && dlmPeriode(k.tglCair || k.tgl)).sort((a, b) => (a.tempo || '').localeCompare(b.tempo || ''));
      const t = rows.reduce((s, k) => { s[0] += k.cair; s[1] += k.tercatat || 0; return s; }, [0, 0]);
      return {
        kepala: ['No', 'No. Kasbon', 'Pemohon', 'Perusahaan', 'Pekerjaan / Proyek', 'Tgl Cair', 'Jatuh Tempo', 'Lewat (hari)', 'Dicairkan', 'Nota Tercatat', 'Status Laporan'],
        baris: rows.map((k, i) => { const lw = k.tempo ? K.selisihHari(k.tempo, K.hariIni()) : 0; return [i + 1, k.no, k.nmPem, K.namaPt(k.pt), pek(k), k.tglCair, k.tempo, lw > 0 ? lw : 0, k.cair, k.tercatat || 0, statusLapTeks(k)]; }),
        total: ['', 'Total ' + rows.length + ' kasbon', '', '', '', '', '', '', t[0], t[1], ''], angka: [7, 8, 9], rp: [8, 9], tanggal: [5, 6],
        lebar: [5, 26, 22, 30, 36, 12, 12, 10, 14, 14, 22]
      };
    }
    if (jenis === 'umur') {
      const rows = semua.filter(k => ST_OUTSTANDING.indexOf(k.status) > -1).map(k => ({ k, h: umur(k) })).sort((a, b) => b.h - a.h);
      const t = [0, 0, 0, 0, 0, 0];
      const baris = rows.map((x, i) => { const e = [0, 0, 0, 0, 0]; e[ember(x.h)] = x.k.cair; e.forEach((v, j) => { t[j] += v; }); t[5] += x.k.cair; return [i + 1, x.k.no, x.k.nmPem, K.namaPt(x.k.pt), pek(x.k), x.k.tglCair, x.h].concat(e, [x.k.cair]); });
      return {
        kepala: ['No', 'No. Kasbon', 'Pemohon', 'Perusahaan', 'Pekerjaan / Proyek', 'Tgl Cair', 'Umur (hari)'].concat(EMBER.map(e => e.t), ['Saldo']),
        baris, total: ['', 'Total ' + rows.length + ' kasbon', '', '', '', '', ''].concat(t), angka: [6, 7, 8, 9, 10, 11, 12], rp: [7, 8, 9, 10, 11, 12], tanggal: [5],
        lebar: [5, 26, 22, 28, 34, 12, 10, 13, 13, 13, 13, 13, 14]
      };
    }
    // nota kontan
    const terlihat = {};
    semua.forEach(k => { terlihat[k.no] = k; });
    const rows = ((K.s.snap && K.s.snap.nk) || []).filter(n => terlihat[n[0]] && dlmPeriode(n[4]) && (!f.st || f.st === n[3])).sort((a, b) => (a[4] || '').localeCompare(b[4] || '') || a[1].localeCompare(b[1]));
    const per = { MENUNGGU: 0, DITERIMA: 0, DITOLAK: 0 };
    rows.forEach(n => { per[n[3]] = (per[n[3]] || 0) + n[2]; });
    return {
      kepala: ['No', 'No. Nota Kontan', 'Tgl Transaksi', 'No. Kasbon', 'Pemohon', 'Perusahaan', 'Alasan', 'Nominal', 'Verifikasi'],
      baris: rows.map((n, i) => { const k = terlihat[n[0]]; return [i + 1, n[1], n[4], n[0], k.nmPem, K.namaPt(k.pt), K.ALASAN_NK[n[5]] || n[5] || '', n[2], n[3] === 'MENUNGGU' ? 'Menunggu' : n[3] === 'DITERIMA' ? 'Diterima' : 'Ditolak']; }),
      total: ['', 'Total ' + rows.length + ' nota', '', '', '', '', '', rows.reduce((s, n) => s + n[2], 0), ''], angka: [7], rp: [7], tanggal: [2],
      lebar: [5, 22, 12, 26, 22, 30, 30, 14, 12],
      ringkas: 'Diterima ' + K.rp(per.DITERIMA) + ' · Ditolak ' + K.rp(per.DITOLAK) + ' · Menunggu ' + K.rp(per.MENUNGGU)
    };
  };
  K.teksSaringan = function (f) {
    const b = [];
    b.push(K.s.pt ? K.namaPt(K.s.pt) : 'Semua perusahaan');
    if (f.prj) b.push(f.prj === '_NP' ? 'Non-proyek' : 'Proyek ' + f.prj);
    if (f.pem) { const k = K.kasbonTerlihat().find(x => x.pem === f.pem); b.push('Pemohon ' + (k ? k.nmPem : f.pem)); }
    if (f.dari || f.sampai) b.push('Periode ' + (f.dari ? K.bulan(f.dari) : 'awal') + ' – ' + (f.sampai ? K.bulan(f.sampai) : 'kini'));
    if (f.st) b.push('Status ' + ((K.STATUS[f.st] || [f.st])[0]));
    return b.join(' · ');
  };
  K.unduhLaporan = function (jenis, f) {
    const D = K.dataLaporan(jenis, f);
    window.unduhXlsx(JENIS[jenis].t + ' ' + K.hariIni(), {
      sheet: JENIS[jenis].t, judul: [JENIS[jenis].t.toUpperCase(), (K.CFG.NAMA_GRUP || 'PT. Sarana Group') + ' · ' + K.teksSaringan(f), 'Per ' + K.tgl(K.hariIni()) + (D.ringkas ? ' · ' + D.ringkas : '')],
      kepala: D.kepala, baris: D.baris.map(r => r.map((v, i) => (D.tanggal || []).indexOf(i) > -1 && v ? K.tgl(v) : v)), total: D.total, angka: D.angka, lebar: D.lebar
    });
  };

  K.rute('laporan', function () {
    const q = K.query();
    const f = K.ls.get('lapf', { jenis: 'daftar', prj: '', pem: '', dari: '', sampai: '', st: '' });
    if (q.jenis && JENIS[q.jenis]) f.jenis = q.jenis;
    const semua = K.kasbonTerlihat();
    const proyek = Array.from(new Set(semua.map(k => k.prj).filter(Boolean))).sort();
    const pemohon = Array.from(new Set(semua.map(k => k.pem))).map(e => ({ e, n: (semua.find(k => k.pem === e) || {}).nmPem || e })).sort((a, b) => a.n.localeCompare(b.n));
    const opsiSt = f.jenis === 'daftar' ? Object.keys(K.STATUS).filter(s => s !== 'DRAF' && s !== 'DIBATALKAN').map(s => [s, K.STATUS[s][0]]) : f.jenis === 'nk' ? [['MENUNGGU', 'Menunggu'], ['DITERIMA', 'Diterima'], ['DITOLAK', 'Ditolak']] : [];
    if (!opsiSt.some(o => o[0] === f.st)) f.st = '';

    K.pasang({
      judul: 'Laporan', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Laporan</div><h1>Laporan Kasbon</h1><p>Saring, cetak ke PDF, atau unduh Excel. Saringan perusahaan mengikuti pilihan di bilah atas.</p></div><div class="row"><button class="btn ghost" type="button" id="lp-xlsx">' + ic('table_view') + 'Excel</button><a class="btn" id="lp-cetak" href="#/cetak/laporan/' + f.jenis + '">' + ic('print') + 'Cetak / PDF</a></div></div>' +
        '<div class="grid g4 keep2">' + Object.keys(JENIS).map(j => '<button type="button" class="kpi ' + (j === f.jenis ? 'lilac' : '') + '" data-jenis="' + j + '" style="' + (j === f.jenis ? 'outline:2px solid var(--violet);' : 'background:var(--card)') + '"><span class="ic">' + ic(JENIS[j].ic, 'fill') + '</span><div class="lbl">' + esc(JENIS[j].t) + '</div><div class="sub">' + esc(JENIS[j].sub) + '</div></button>').join('') + '</div>' +
        '<div class="card"><div class="row" style="margin-bottom:14px">' +
        '<select id="lp-prj" class="inp" style="flex:1;min-width:150px;border-radius:999px"><option value="">Semua proyek</option><option value="_NP"' + (f.prj === '_NP' ? ' selected' : '') + '>Non-proyek</option>' + proyek.map(p => '<option' + (f.prj === p ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select>' +
        '<select id="lp-pem" class="inp" style="flex:1;min-width:150px;border-radius:999px"><option value="">Semua pemohon</option>' + pemohon.map(p => '<option value="' + esc(p.e) + '"' + (f.pem === p.e ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select>' +
        (f.jenis !== 'umur' ? '<label class="row nowrap small bold" style="gap:6px">Dari <input id="lp-dari" type="month" class="inp" style="width:auto;border-radius:999px" value="' + esc(f.dari) + '"></label><label class="row nowrap small bold" style="gap:6px">Sampai <input id="lp-sampai" type="month" class="inp" style="width:auto;border-radius:999px" value="' + esc(f.sampai) + '"></label>' : '') +
        (opsiSt.length ? '<select id="lp-st" class="inp" style="flex:1;min-width:150px;border-radius:999px"><option value="">Semua status</option>' + opsiSt.map(o => '<option value="' + o[0] + '"' + (f.st === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' : '') +
        '</div><div id="lp-isi"></div></div>',
      init: el => {
        const gambar = () => {
          K.ls.set('lapf', f);
          const D = K.dataLaporan(f.jenis, f);
          K.$('#lp-cetak', el).setAttribute('href', '#/cetak/laporan/' + f.jenis);
          K.$('#lp-isi', el).innerHTML = '<div class="row between small muted" style="margin-bottom:10px"><span>' + esc(K.teksSaringan(f)) + '</span><span>' + D.baris.length + ' baris' + (D.ringkas ? ' · ' + esc(D.ringkas) : '') + '</span></div>' +
            (D.baris.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr>' + D.kepala.map((h, i) => '<th class="' + (D.angka.indexOf(i) > -1 ? 'rp' : '') + '">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
              D.baris.map(r => '<tr' + (/^KSB\//.test(r[1]) || /^KSB\//.test(r[3]) ? ' class="klik" data-no="' + esc(/^KSB\//.test(r[1]) ? r[1] : r[3]) + '"' : '') + '>' + r.map((v, i) => '<td data-l="' + esc(D.kepala[i]) + '" class="' + (D.angka.indexOf(i) > -1 ? 'rp' : '') + (i === 1 ? ' mono' : '') + '">' + (D.rp.indexOf(i) > -1 ? K.rp(v) : (D.tanggal || []).indexOf(i) > -1 ? esc(K.tgl(v)) : esc(v)) + '</td>').join('') + '</tr>').join('') +
              '<tr class="tot">' + D.total.map((v, i) => '<td class="' + (D.angka.indexOf(i) > -1 ? 'rp' : '') + '">' + (D.rp.indexOf(i) > -1 && typeof v === 'number' ? K.rp(v) : esc(v)) + '</td>').join('') + '</tr></tbody></table></div>'
              : K.kosong('Tidak ada data', 'Ubah saringan untuk melihat data lain.'));
        };
        gambar();
        K.on(el, 'click', '[data-jenis]', (e, t) => { f.jenis = t.getAttribute('data-jenis'); K.ls.set('lapf', f); K.ke('#/laporan?jenis=' + f.jenis); });
        [['#lp-prj', 'prj'], ['#lp-pem', 'pem'], ['#lp-dari', 'dari'], ['#lp-sampai', 'sampai'], ['#lp-st', 'st']].forEach(([s, k]) => { const x = K.$(s, el); if (x) x.addEventListener('change', e => { f[k] = e.target.value; gambar(); }); });
        K.on(el, 'click', 'tr[data-no]', (e, t) => K.ke(K.urlKasbon(t.getAttribute('data-no'))));
        K.$('#lp-xlsx', el).addEventListener('click', () => K.unduhLaporan(f.jenis, f));
      }
    });
  }, { hidup: true });
})();
