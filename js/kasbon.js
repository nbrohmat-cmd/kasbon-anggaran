/* =========================================================================
   KASBON ANGGARAN PROYEK — kasbon.js
   Daftar kasbon, form pengajuan + kalkulator analisa biaya, detail + persetujuan berjenjang (PIN + TTD QR),
   pencairan bertahap, inbox persetujuan & pencairan.
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;

  /* ======================= DAFTAR KASBON ======================= */
  const TAB = {
    semua: { t: 'Semua', f: () => true },
    draf: { t: 'Draf', f: k => ['DRAF', 'REVISI'].indexOf(k.status) > -1 },
    proses: { t: 'Dalam Persetujuan', f: k => /^MENUNGGU_/.test(k.status) },
    berjalan: { t: 'Berjalan', f: k => ['DISETUJUI', 'CAIR_SEBAGIAN', 'CAIR_PENUH', 'DILAPORKAN', 'PENYELESAIAN'].indexOf(k.status) > -1 },
    lapor: { t: 'Perlu Dilaporkan', f: k => ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) > -1 },
    selesai: { t: 'Selesai', f: k => k.status === 'SELESAI' },
    tolak: { t: 'Ditolak', f: k => k.status === 'DITOLAK' }
  };

  K.rute('kasbon', function () {
    const q = K.query();
    const st = K.ls.get('daftar', { tab: 'semua', prj: '', pem: '', bln: '' });
    if (q.tab && TAB[q.tab]) st.tab = q.tab;
    st.q = q.q !== undefined ? q.q : (st.q || '');
    const semua = K.kasbonTerlihat();
    const bisaAjukan = K.akses().some(a => a.peran === 'PELAKSANA') || K.isSuper();
    const proyek = Array.from(new Set(semua.map(k => k.prj).filter(Boolean))).sort();
    const pemohon = Array.from(new Set(semua.map(k => k.pem))).map(e => ({ e, n: (semua.find(k => k.pem === e) || {}).nmPem || e })).sort((a, b) => a.n.localeCompare(b.n));

    K.pasang({
      judul: 'Pengajuan Kasbon', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Kasbon</div><h1>Pengajuan Kasbon</h1><p>Semua kasbon yang bisa Anda lihat, terbaru di atas.</p></div>' + (bisaAjukan ? '<a class="btn" href="#/kasbon/baru">' + ic('add_circle') + 'Ajukan Kasbon</a>' : '') + '</div>' +
        '<div class="tabs" id="tabs"></div>' +
        '<div class="card"><div class="row" style="margin-bottom:14px"><div class="search" style="max-width:none;flex:2;min-width:200px">' + ic('search') + '<input id="f-q" placeholder="Cari no. kasbon, pekerjaan, pemohon" value="' + esc(st.q) + '"></div>' +
        '<select id="f-prj" class="inp" style="flex:1;min-width:150px;border-radius:999px"><option value="">Semua proyek</option><option value="_NP"' + (st.prj === '_NP' ? ' selected' : '') + '>Non-proyek</option>' + proyek.map(p => '<option' + (st.prj === p ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select>' +
        '<select id="f-pem" class="inp" style="flex:1;min-width:150px;border-radius:999px"><option value="">Semua pemohon</option>' + pemohon.map(p => '<option value="' + esc(p.e) + '"' + (st.pem === p.e ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select>' +
        '<input id="f-bln" type="month" class="inp" style="flex:1;min-width:150px;border-radius:999px" value="' + esc(st.bln) + '" aria-label="Bulan diajukan"></div><div id="tbl"></div></div>',
      init: el => {
        const gambar = () => {
          const qq = st.q.toLowerCase();
          const sesuai = semua.filter(k => (!qq || (k.no + ' ' + k.pek + ' ' + k.nmPem + ' ' + k.prj).toLowerCase().indexOf(qq) > -1) &&
            (!st.prj || (st.prj === '_NP' ? k.jenis === 'NONPROYEK' : k.prj === st.prj)) && (!st.pem || k.pem === st.pem) && (!st.bln || (k.tgl || '').slice(0, 7) === st.bln));
          K.$('#tabs', el).innerHTML = Object.keys(TAB).map(t => '<button class="' + (st.tab === t ? 'on' : '') + '" data-tab="' + t + '">' + esc(TAB[t].t) + ' <span class="n">' + sesuai.filter(TAB[t].f).length + '</span></button>').join('');
          const baris = sesuai.filter(TAB[st.tab].f).sort((a, b) => (b.ubah || '').localeCompare(a.ubah || ''));
          K.$('#tbl', el).innerHTML = baris.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>No. Kasbon</th><th>Pekerjaan</th><th>Pemohon</th><th>Diajukan</th><th class="rp">Pengajuan</th><th class="rp">Disetujui</th><th class="rp">Dicairkan</th><th>Status</th></tr></thead><tbody>' +
            baris.map(k => '<tr class="klik" data-no="' + esc(k.no) + '"><td data-l="No."><b class="mono">' + esc(k.no) + '</b></td><td data-l="Pekerjaan">' + esc(k.pek) + '<div class="small muted">' + esc(k.pt) + (k.prj ? ' · ' + esc(k.prj) : ' · Non-proyek') + '</div></td><td data-l="Pemohon">' + esc(k.nmPem || k.pem) + '</td><td data-l="Diajukan">' + esc(K.tgl(k.tgl)) + '</td><td class="rp" data-l="Pengajuan">' + K.rp(k.aju) + '</td><td class="rp" data-l="Disetujui">' + K.rp(k.setuju) + '</td><td class="rp" data-l="Dicairkan">' + K.rp(k.cair) + '</td><td data-l="Status">' + K.chip(k.status) + (K.lewatTempo(k) ? ' <span class="chip c-telat">Lewat tempo</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
            : K.kosong('Tidak ada kasbon', 'Ubah saringan atau tab untuk melihat kasbon lain.', bisaAjukan ? '<a class="btn sm" style="margin-top:12px" href="#/kasbon/baru">' + ic('add') + 'Ajukan Kasbon</a>' : '');
          K.ls.set('daftar', { tab: st.tab, prj: st.prj, pem: st.pem, bln: st.bln });
        };
        gambar();
        K.on(el, 'click', '[data-tab]', (e, t) => { st.tab = t.getAttribute('data-tab'); gambar(); });
        K.on(el, 'click', 'tr[data-no]', (e, t) => K.ke(K.urlKasbon(t.getAttribute('data-no'))));
        K.on(el, 'mouseover', 'tr[data-no]', (e, t) => K.prefetch(t.getAttribute('data-no')));
        K.$('#f-q', el).addEventListener('input', K.debounce(e => { st.q = e.target.value; gambar(); }, 250));
        ['prj', 'pem', 'bln'].forEach(k => K.$('#f-' + k, el).addEventListener('change', e => { st[k] = e.target.value; gambar(); }));
      }
    });
  }, { hidup: true });

  /* ======================= FORM PENGAJUAN ======================= */
  function akunKosong(kode) { return { kodeAkun: kode, keterangan: '', ketManual: false, rincian: [] }; }
  const jumlahBaris = r => Math.round((Number(r.vol1) || 0) * (r.vol2 === '' || r.vol2 === undefined || r.vol2 === null ? 1 : Number(r.vol2) || 0) * (Number(r.harga) || 0));
  const totalAkun = a => a.rincian.reduce((s, r) => s + jumlahBaris(r), 0);
  K.jumlahBaris = jumlahBaris;
  /** Keterangan otomatis dari baris kalkulator: "5 org × 6 hari @Rp150.000 (Teknisi PJU) + …" */
  K.ketOtomatis = a => a.rincian.filter(r => r.uraian).map(r => K.fmtAngka(r.vol1) + (r.sat1 ? ' ' + r.sat1 : '') + (Number(r.vol2) && Number(r.vol2) !== 1 || r.sat2 ? ' × ' + K.fmtAngka(r.vol2 || 1) + (r.sat2 ? ' ' + r.sat2 : '') : '') + ' @' + K.rp(r.harga).replace(' ', '') + ' (' + r.uraian + ')').join(' + ');

  /** Aturan blokir di sisi klien (server tetap memeriksa ulang): lewat tempo, atau periode sebelumnya proyek yang sama belum dilaporkan. */
  K.blokirUntuk = function (st) {
    const snap = K.s.snap || {};
    if (snap.kecualiSampai && snap.kecualiSampai >= K.hariIni()) return [];
    const mulai = st && st.jenis === 'PROYEK' && st.periode ? st.periode + '-01' : '9999-12-31';
    const out = [];
    (snap.kasbon || []).forEach(k => {
      if (k.pem !== K.s.email || (st && k.no === st.no) || ['CAIR_SEBAGIAN', 'CAIR_PENUH'].indexOf(k.status) === -1) return;
      if (k.tempo && k.tempo < K.hariIni()) out.push({ no: k.no, alasan: 'Laporan realisasi lewat jatuh tempo ' + K.tgl(k.tempo) + '.' });
      else if (st && st.jenis === 'PROYEK' && k.jenis === 'PROYEK' && k.prj === st.kodeProyek && k.mulai < mulai) out.push({ no: k.no, alasan: 'Laporan periode sebelumnya untuk proyek ini belum dikirim.' });
    });
    return out;
  };

  function bukaForm(no) {
    const b = K.s.boot;
    const ptP = K.ptPelaksana();
    if (!ptP.length) {
      K.pasang({ judul: 'Pengajuan Baru', kembali: '#/kasbon', html: '<div class="card">' + K.kosong('Anda bukan Pelaksana', 'Hanya pengguna berperan Pelaksana yang bisa mengajukan kasbon. Hubungi Admin.') + '</div>' });
      return;
    }
    const proyekBoleh = (b.proyek || []).filter(p => p.status === 'Aktif' && ptP.indexOf(p.kodePerusahaan) > -1);
    const kunciSimpan = 'form:' + (no || 'baru');
    let st = K.ls.get(kunciSimpan, null);
    const muat = async () => {
      if (no) {
        const d = await K.ambilDetail(no, true);
        if (!d.bisa.ubah) { K.ls.del(kunciSimpan); K.toast('Kasbon ini tidak bisa diubah lagi.', 'warn'); K.ke(K.urlKasbon(no)); return null; }
        if (!st) {
          const k = d.kasbon;
          st = { no, jenis: k.jenis, kodeProyek: k.prj, periode: (k.mulai || '').slice(0, 7), kodePerusahaan: k.pt, namaKegiatan: k.jenis === 'NONPROYEK' ? k.pek : '', tglMulai: k.mulai, tglSelesai: k.selesai, catatan: k.cat,
            akun: d.akun.map(a => { const x = { kodeAkun: a.kodeAkun, keterangan: a.keterangan || '', rincian: a.rincian.map(r => ({ uraian: r.uraian, vol1: r.vol1, sat1: r.sat1, vol2: r.vol2, sat2: r.sat2, harga: r.harga })) }; x.ketManual = !!x.keterangan && x.keterangan !== K.ketOtomatis(x); return x; }) };
        }
      }
      if (!st) st = { no: '', jenis: proyekBoleh.length ? 'PROYEK' : 'NONPROYEK', kodeProyek: proyekBoleh.length === 1 ? proyekBoleh[0].kodeProyek : '', periode: K.bulanIni(), kodePerusahaan: ptP.length === 1 ? ptP[0] : '', namaKegiatan: '', tglMulai: K.hariIni(), tglSelesai: K.hariIni(), catatan: '', akun: [] };
      return st;
    };
    K.pasang({ judul: no ? 'Ubah Draf' : 'Pengajuan Baru', kembali: no ? K.urlKasbon(no) : '#/kasbon', html: '<div class="card"><div class="sk" style="height:220px"></div></div>' });
    muat().then(s => { if (s) gambarForm(s, kunciSimpan, proyekBoleh, ptP); }).catch(K.galat);
  }

  function gambarForm(st, kunciSimpan, proyekBoleh, ptP) {
    let selesai = false;
    const simpanLokal = K.debounce(() => { if (!selesai) K.ls.set(kunciSimpan, st); }, 300);
    const ambang = Number(K.pengaturan('AMBANG_DIRUT')) || 5000000;
    const pt = () => st.jenis === 'PROYEK' ? ((K.ix.proyek[st.kodeProyek] || {}).kodePerusahaan || '') : st.kodePerusahaan;
    const blokir = () => K.blokirUntuk(st);
    const blok = blokir();
    const tempo = () => {
      if (st.jenis === 'PROYEK') { if (!st.periode) return ''; const [y, m] = st.periode.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
      return st.tglSelesai ? K.tambahHari(st.tglSelesai, Number(K.pengaturan('TEMPO_NONPROYEK_HARI')) || 7) : '';
    };

    const html = '<div class="grid g-side">' +
      '<div class="stack">' +
      '<div class="card"><div class="crumb"><a href="#/kasbon">Kasbon</a>' + ic('chevron_right') + '<span>' + (st.no ? 'Ubah draf' : 'Form Pengajuan Baru') + '</span>' + (st.no ? '<span class="chip c-draf" style="margin-left:auto">' + esc(st.no) + '</span>' : '<span class="chip c-tunggu" style="margin-left:auto">DRAF BARU · tersimpan otomatis di perangkat</span>') + '</div>' +
      '<div class="card tint flat" style="display:flex;gap:14px;align-items:center;margin:8px 0 18px"><div style="flex:1"><h1 style="margin:0;font-size:26px;font-weight:800">Pengajuan Kasbon Anggaran</h1><p class="muted" style="margin:4px 0 0">Rencanakan biaya per akun COA. Nominal setiap akun dihitung otomatis dari kalkulator analisa biaya.</p></div><span class="tile lilac" style="width:56px;height:56px;border-radius:18px;display:grid;place-items:center">' + ic('account_balance_wallet') + '</span></div>' +
      (blok.length ? '<div class="note bad" style="margin-bottom:14px">' + ic('block') + '<div><b>Pengajuan baru ditahan</b>' + esc(blok.map(k => k.no + ': ' + k.alasan).join(' ')) + ' Anda tetap bisa menyimpan draf, tetapi baru bisa mengirim setelah laporannya dikirim atau Direktur Utama membuka pengecualian. <a href="#/realisasi/' + encodeURIComponent(blok[0].no) + '">Buat laporan</a></div></div>' : '') +
      '<div class="lbl-h" style="margin-bottom:8px">' + ic('category') + ' Jenis kasbon</div><div class="seg" id="jenis" style="margin-bottom:18px"><button type="button" data-j="PROYEK">' + ic('engineering') + 'Kasbon Proyek</button><button type="button" data-j="NONPROYEK">' + ic('apartment') + 'Kasbon Non-Proyek (Operasional)</button></div>' +
      '<div id="kepala"></div></div>' +
      '<div class="card"><div class="card-h"><div><h2>Rincian Kebutuhan per Akun COA <span class="chip c-sebagian" id="n-akun"></span></h2><p>Setiap akun wajib diuraikan di kalkulator analisa biaya (Vol 1 × Vol 2 × Harga Satuan).</p></div><button class="btn" type="button" id="tambah-akun">' + ic('add_circle') + 'Tambah Akun COA</button></div><div class="stack" id="daftar-akun"></div>' +
      '<div class="note" style="margin-top:14px">' + ic('info') + '<div>Nominal per akun dikunci otomatis oleh kalkulator rincian biaya. Keterangan terisi dari baris kalkulator dan bisa diubah.</div></div>' +
      '<div class="field" style="margin-top:14px"><label for="f-cat">Catatan untuk pemeriksa <span class="opt">opsional</span></label><textarea id="f-cat" maxlength="500" placeholder="Mis. kebutuhan mendesak untuk audit lapangan">' + esc(st.catatan || '') + '</textarea></div></div></div>' +
      '<div class="stack sticky"><div class="card tint"><div class="card-h"><div><small class="bold" style="color:var(--violet-deep);letter-spacing:.06em">RINGKASAN KASBON ANGGARAN</small></div><span class="chip outline" id="s-n"></span></div>' +
      '<div class="card flat" style="padding:16px"><small class="muted bold">TOTAL PENGAJUAN KASBON</small><div style="font-size:30px;font-weight:800;letter-spacing:-.02em" class="num" id="s-total"></div><div class="small muted" id="s-terbilang"></div></div><div class="stack" id="s-akun" style="gap:6px;margin:14px 0;font-size:12.5px"></div>' +
      '<div id="s-jalur"></div><div id="s-blok" style="margin-top:10px"></div>' +
      '<button class="btn lg block" type="button" id="kirim" style="margin-top:14px">' + ic('send') + 'Kirim Pengajuan</button><button class="btn ghost block" type="button" id="draf" style="margin-top:10px">' + ic('save') + 'Simpan Draf</button>' +
      (st.no ? '<button class="link-btn" type="button" id="batal" style="margin:12px auto 0;display:block;color:var(--coral-ink)">Batalkan draf ini</button>' : '') + '</div>' +
      '<div class="card"><div class="card-h"><h3>' + ic('policy') + ' Aturan Kebijakan Kasbon</h3></div><ul class="small muted" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px"><li>Pengajuan di atas ' + K.rp(ambang) + ' wajib disetujui Direktur Utama.</li><li>Bukti nota wajib per akun saat realisasi. Nota kontan pengganti maks ' + K.rp(K.pengaturan('NK_MAKS_PER_ENTRI')) + ' per transaksi.</li><li>Laporan kasbon proyek jatuh tempo di akhir periode anggaran; non-proyek ' + (K.pengaturan('TEMPO_NONPROYEK_HARI') || 7) + ' hari setelah pelaksanaan.</li></ul><button class="link-btn" type="button" data-coa style="margin-top:10px">Lihat panduan akun COA</button></div></div></div>';

    K.pasang({
      judul: st.no ? 'Ubah Draf' : 'Pengajuan Baru', kembali: st.no ? K.urlKasbon(st.no) : '#/kasbon', html,
      init: el => {
        const gambarKepala = () => {
          K.$$('#jenis button', el).forEach(b => b.classList.toggle('on', b.getAttribute('data-j') === st.jenis));
          let h;
          if (st.jenis === 'PROYEK') {
            const p = K.ix.proyek[st.kodeProyek];
            h = '<div class="field"><label for="f-prj">' + ic('engineering') + ' Pilih proyek pelaksanaan</label><select id="f-prj"><option value="">— pilih proyek —</option>' + proyekBoleh.map(x => '<option value="' + esc(x.kodeProyek) + '"' + (x.kodeProyek === st.kodeProyek ? ' selected' : '') + '>' + esc(x.kodeProyek + ' – ' + x.namaProyek) + '</option>').join('') + '</select>' + (proyekBoleh.length ? '' : '<span class="err">Belum ada proyek aktif di perusahaan Anda. Minta Admin menambahkannya.</span>') + '</div>' +
              (p ? '<div class="grid g3" style="margin-top:12px;gap:10px"><div class="card flat" style="padding:12px;display:flex;gap:10px;align-items:center">' + ic('apartment') + '<div><small class="muted tiny bold">PERUSAHAAN</small><div class="bold small">' + esc(K.namaPt(p.kodePerusahaan)) + '</div></div></div><div class="card flat" style="padding:12px;display:flex;gap:10px;align-items:center">' + ic('tag') + '<div><small class="muted tiny bold">KODE PROYEK</small><div class="bold small">' + esc(p.kodeProyek) + '</div></div></div><div class="card flat" style="padding:12px;display:flex;gap:10px;align-items:center">' + ic('location_on') + '<div><small class="muted tiny bold">LOKASI</small><div class="bold small">' + esc(p.lokasi || '-') + '</div></div></div></div>' : '') +
              '<div class="grid g2" style="margin-top:14px"><div class="field"><label>' + ic('event') + ' Tanggal diajukan</label><input value="' + esc(K.tgl(K.hariIni())) + ' · otomatis" readonly></div><div class="field"><label for="f-per">' + ic('date_range') + ' Periode anggaran &amp; jatuh tempo</label><div class="row nowrap"><input id="f-per" type="month" value="' + esc(st.periode) + '" style="flex:1"><span class="chip c-telat">Tempo ' + esc(K.tgl(tempo())) + '</span></div></div></div>';
          } else {
            h = '<div class="grid g2"><div class="field"><label for="f-pt">' + ic('apartment') + ' Perusahaan</label><select id="f-pt"><option value="">— pilih —</option>' + ptP.map(k => '<option value="' + esc(k) + '"' + (k === st.kodePerusahaan ? ' selected' : '') + '>' + esc(k + ' · ' + K.namaPt(k)) + '</option>').join('') + '</select></div>' +
              '<div class="field"><label for="f-keg">' + ic('event_note') + ' Nama kegiatan</label><input id="f-keg" maxlength="200" placeholder="Mis. Operasional workshop Sidoarjo" value="' + esc(st.namaKegiatan) + '"></div></div>' +
              '<div class="grid g3" style="margin-top:14px"><div class="field"><label>Tanggal diajukan</label><input value="' + esc(K.tgl(K.hariIni())) + '" readonly></div><div class="field"><label for="f-mulai">Pelaksanaan mulai</label><input id="f-mulai" type="date" value="' + esc(st.tglMulai) + '"></div><div class="field"><label for="f-selesai">Pelaksanaan selesai</label><input id="f-selesai" type="date" value="' + esc(st.tglSelesai) + '"></div></div>' +
              '<div class="note warn" style="margin-top:12px">' + ic('schedule') + '<div>Laporan realisasi paling lambat <b style="display:inline">' + esc(K.tgl(tempo())) + '</b> (' + (K.pengaturan('TEMPO_NONPROYEK_HARI') || 7) + ' hari setelah pelaksanaan selesai).</div></div>';
          }
          K.$('#kepala', el).innerHTML = h;
        };
        const gambarAkun = () => {
          const daftar = K.$('#daftar-akun', el);
          daftar.innerHTML = st.akun.length ? st.akun.map((a, i) => {
            const t = totalAkun(a);
            const ket = a.ketManual ? a.keterangan : K.ketOtomatis(a);
            const c = K.ix.coa[a.kodeAkun] || {};
            return '<div class="akun-card" data-i="' + i + '"><div class="hd"><span class="code-badge">COA ' + esc(a.kodeAkun) + '</span><b>' + esc(c.namaAkun || a.kodeAkun) + '</b>' + (c.faktural ? '<span class="chip c-tolak">Wajib faktur</span>' : '') + '</div>' +
              '<div class="row"><span class="via">' + ic('calculate') + ' Dihitung via kalkulator</span><span class="nom">' + K.rp(t) + '</span></div>' +
              '<div class="box"><div><small>Uraian kebutuhan lapangan</small>' + (a.rincian.length ? esc(a.rincian.map(r => r.uraian).join(', ')) : '<span style="color:var(--coral-ink);font-weight:700">Belum ada rincian. Klik "Isi Analisa".</span>') + '</div><div><small>Keterangan formula</small><textarea class="inp" data-ket="' + i + '" rows="2" style="min-height:60px;font-size:12.5px" placeholder="Terisi otomatis dari kalkulator">' + esc(ket) + '</textarea></div></div>' +
              '<div class="row between"><span class="small muted">' + ic('task_alt') + ' ' + a.rincian.length + ' rincian item analisa tersimpan</span><div class="row"><button class="btn soft sm" type="button" data-calc="' + i + '">' + ic('calculate') + (a.rincian.length ? 'Edit Analisa' : 'Isi Analisa') + '</button><button class="icon-btn" type="button" data-hapus="' + i + '" aria-label="Hapus akun" style="width:34px;height:34px;color:var(--coral)">' + ic('delete') + '</button></div></div></div>';
          }).join('') : '<div class="cam" id="cam-akun" role="button" tabindex="0">' + ic('playlist_add') + 'Tambah akun COA pertama<span class="small muted" style="font-weight:500">Mis. 6700.120 Biaya konsumsi dan lembur</span></div>';
          K.$('#n-akun', el).textContent = st.akun.length + ' akun';
          gambarRingkas();
        };
        const gambarRingkas = () => {
          const total = st.akun.reduce((s, a) => s + totalAkun(a), 0);
          K.$('#s-total', el).innerHTML = '<span style="font-size:16px;color:var(--violet-deep)">Rp</span> ' + K.rp(total, false);
          K.$('#s-terbilang', el).textContent = total ? 'Terbilang: ' + K.terbilang(total) : '';
          K.$('#s-n', el).textContent = st.akun.length + ' akun COA';
          K.$('#s-akun', el).innerHTML = st.akun.map(a => '<div class="row between nowrap"><span class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(a.kodeAkun + ' ' + K.namaAkun(a.kodeAkun)) + '</span><b class="num">' + K.rp(totalAkun(a)) + '</b></div>').join('');
          K.$('#s-jalur', el).innerHTML = total > ambang
            ? '<div class="note warn">' + ic('gavel') + '<div><b>JALUR PERSETUJUAN DIREKSI</b>Pengajuan &gt; ' + K.rp(ambang) + ' wajib disetujui Direktur Utama.</div></div>'
            : '<div class="note">' + ic('route') + '<div><b>JALUR REGULER</b>Kabag → Cost Control → Keuangan.</div></div>';
          const valid = st.akun.length && st.akun.every(a => a.rincian.length) && (st.jenis === 'PROYEK' ? st.kodeProyek && st.periode : st.kodePerusahaan && st.namaKegiatan && st.tglMulai);
          const bk = blokir();
          K.$('#s-blok', el).innerHTML = bk.length ? '<div class="note bad">' + ic('block') + '<div><b>Pengiriman ditahan</b>' + esc(bk.map(x => x.no + ': ' + x.alasan).join(' ')) + '</div></div>'
            : valid ? '<div class="note ok">' + ic('verified') + '<div><b>Validasi pelaksana lolos</b>Tidak ada kasbon menumpuk.</div></div>' : '';
          K.$('#kirim', el).disabled = !!bk.length;
          simpanLokal();
        };
        gambarKepala(); gambarAkun();

        K.on(el, 'click', '#jenis button', (e, t) => { st.jenis = t.getAttribute('data-j'); gambarKepala(); gambarRingkas(); });
        el.addEventListener('change', e => {
          const id = e.target.id;
          if (id === 'f-prj') { st.kodeProyek = e.target.value; gambarKepala(); }
          if (id === 'f-per') { st.periode = e.target.value; gambarKepala(); }
          if (id === 'f-pt') st.kodePerusahaan = e.target.value;
          if (id === 'f-mulai') { st.tglMulai = e.target.value; if (!st.tglSelesai || st.tglSelesai < st.tglMulai) st.tglSelesai = st.tglMulai; gambarKepala(); }
          if (id === 'f-selesai') { st.tglSelesai = e.target.value; gambarKepala(); }
          gambarRingkas();
        });
        el.addEventListener('input', e => {
          if (e.target.id === 'f-keg') { st.namaKegiatan = e.target.value; simpanLokal(); }
          if (e.target.id === 'f-cat') { st.catatan = e.target.value; simpanLokal(); }
          if (e.target.hasAttribute('data-ket')) { const a = st.akun[+e.target.getAttribute('data-ket')]; a.keterangan = e.target.value; a.ketManual = true; simpanLokal(); }
        });
        const tambah = async () => {
          const kodePt = pt();
          if (!kodePt) { K.toast(st.jenis === 'PROYEK' ? 'Pilih proyek dulu.' : 'Pilih perusahaan dulu.', 'warn'); return; }
          const kode = await K.pilihAkun(kodePt, st.akun.map(a => a.kodeAkun));
          if (!kode) return;
          const a = akunKosong(kode);
          st.akun.push(a);
          gambarAkun();
          const hasil = await K.kalkulator(a);
          if (hasil) { st.akun[st.akun.length - 1] = hasil; gambarAkun(); }
        };
        K.$('#tambah-akun', el).addEventListener('click', tambah);
        K.on(el, 'click', '#cam-akun', tambah);
        K.on(el, 'click', '[data-calc]', async (e, t) => { const i = +t.getAttribute('data-calc'); const h = await K.kalkulator(st.akun[i]); if (h) { st.akun[i] = h; gambarAkun(); } });
        K.on(el, 'click', '[data-hapus]', async (e, t) => { const i = +t.getAttribute('data-hapus'); if (st.akun[i].rincian.length && !(await K.konfirmasi('Hapus akun?', 'Akun ' + esc(st.akun[i].kodeAkun) + ' beserta rinciannya akan dihapus dari pengajuan.', 'Hapus', 'danger'))) return; st.akun.splice(i, 1); gambarAkun(); });
        K.on(el, 'click', '[data-coa]', () => K.panduanCoa());

        const payload = () => ({
          no: st.no, jenis: st.jenis, kodeProyek: st.kodeProyek, periode: st.periode, kodePerusahaan: st.kodePerusahaan, namaKegiatan: st.namaKegiatan,
          tglMulai: st.tglMulai, tglSelesai: st.tglSelesai, catatan: st.catatan,
          akun: st.akun.map(a => ({ kodeAkun: a.kodeAkun, keterangan: a.ketManual ? a.keterangan : K.ketOtomatis(a), rincian: a.rincian }))
        });
        const simpan = async () => {
          const r = await K.api('kasbon.simpan', payload(), { tulis: true, sesudah: K.sesudahUntuk(st.no || '') });
          selesai = true;
          st.no = r.no;
          K.ls.del('form:baru'); K.ls.del('form:' + r.no);
          return r;
        };
        K.$('#draf', el).addEventListener('click', e => K.sibuk(e.currentTarget, async () => {
          try { const r = await simpan(); K.toast('Draf ' + r.no + ' tersimpan.', 'ok'); K.ke(K.urlKasbon(r.no)); } catch (er) { K.galat(er); }
        }));
        K.$('#kirim', el).addEventListener('click', e => {
          if (!st.akun.length) return K.toast('Tambahkan minimal satu akun COA.', 'warn');
          const kosong = st.akun.find(a => !a.rincian.length);
          if (kosong) return K.toast('Akun ' + kosong.kodeAkun + ' belum diisi analisanya.', 'warn');
          K.sibuk(e.currentTarget, async () => {
            try {
              const r = await simpan();
              const total = st.akun.reduce((s, a) => s + totalAkun(a), 0);
              const ok = await K.mintaPin('Kirim & tanda tangani', 'Anda mengajukan <b>' + K.rp(total) + '</b>. Masukkan PIN untuk membubuhkan TTD QR "Dibuat".', pin => K.api('kasbon.kirim', { no: r.no, pin }, { tulis: true, sesudah: K.sesudahUntuk(r.no) }));
              if (!ok) { K.toast('Draf ' + r.no + ' tersimpan, belum dikirim.', 'warn'); K.ke(K.urlKasbon(r.no)); return; }
              K.toast('Pengajuan ' + r.no + ' terkirim ke Kabag.', 'ok');
              K.ke(K.urlKasbon(r.no));
            } catch (er) { K.galat(er); }
          });
        });
        const btnBatal = K.$('#batal', el);
        if (btnBatal) btnBatal.addEventListener('click', async () => {
          if (!(await K.konfirmasi('Batalkan draf?', 'Draf ' + esc(st.no) + ' akan dibatalkan. Nomornya tetap tercatat.', 'Batalkan draf', 'danger'))) return;
          try { await K.api('kasbon.batal', { no: st.no }, { tulis: true }); K.ls.del(kunciSimpan); K.toast('Draf dibatalkan.', 'ok'); K.sinkron(true); K.ke('#/kasbon'); } catch (er) { K.galat(er); }
        });
      }
    });
  }

  K.rute('kasbon/baru', () => bukaForm(''));
  K.rute('ubah/:no', p => bukaForm(p.no));

  /** Pilih akun COA (modal pencarian, dikelompokkan). */
  K.pilihAkun = function (kodePt, sudah) {
    const coa = (K.s.boot.coa || []).filter(c => !c.aktifDi || c.aktifDi === 'ALL' || c.aktifDi.split(',').indexOf(kodePt) > -1);
    let q = '';
    return K.modal({
      judul: 'Pilih Akun COA', sub: 'Perusahaan ' + esc(K.namaPt(kodePt)), ikon: 'account_tree', lebar: 'wide',
      isi: '<div class="search" style="max-width:none">' + ic('search') + '<input id="cari-akun" placeholder="Cari kode atau nama akun"></div><div id="hasil-akun" class="stack" style="gap:6px;max-height:55vh;overflow:auto"></div>',
      saatBuka: (el, tutup) => {
        const gambar = () => {
          const qq = q.toLowerCase();
          let kel = '';
          K.$('#hasil-akun', el).innerHTML = coa.filter(c => c.level === 'Judul' || (!qq || (c.kodeAkun + ' ' + c.namaAkun).toLowerCase().indexOf(qq) > -1)).map(c => {
            if (c.level === 'Judul') { kel = '<div class="small bold" style="color:var(--violet-deep);margin-top:8px">' + esc(c.kodeAkun + ' · ' + c.namaAkun) + '</div>'; return ''; }
            const h = kel; kel = '';
            const dipakai = sudah.indexOf(c.kodeAkun) > -1;
            return h + '<button class="li" type="button" data-kode="' + esc(c.kodeAkun) + '"' + (dipakai ? ' disabled style="opacity:.45"' : '') + '><span class="code-badge">' + esc(c.kodeAkun) + '</span><span class="t"><b>' + esc(c.namaAkun) + '</b>' + (c.faktural ? '<small>Wajib faktur pajak</small>' : '') + '</span>' + (dipakai ? '<span class="chip">Sudah dipilih</span>' : ic('add')) + '</button>';
          }).join('');
        };
        gambar();
        K.$('#cari-akun', el).addEventListener('input', e => { q = e.target.value; gambar(); });
        K.on(el, 'click', '[data-kode]', (e, t) => { if (!t.disabled) tutup(t.getAttribute('data-kode')); });
        setTimeout(() => K.$('#cari-akun', el).focus(), 80);
      }
    });
  };

  /** Kalkulator analisa biaya untuk satu akun. Mengembalikan salinan akun yang diperbarui, atau null. */
  K.kalkulator = function (akunAsli) {
    const a = JSON.parse(JSON.stringify(akunAsli));
    if (!a.rincian.length) a.rincian.push({ uraian: '', vol1: '', sat1: '', vol2: 1, sat2: '', harga: '' });
    const hp = window.matchMedia('(max-width: 767px)').matches;
    return K.modal({
      laci: true, judul: 'Kalkulator Analisa Biaya', ikon: 'calculate',
      sub: '<span class="code-badge">COA ' + esc(a.kodeAkun) + '</span> ' + esc(K.namaAkun(a.kodeAkun)),
      isi: '<div><span class="formula">' + ic('functions') + ' Rumus: Vol 1 × Vol 2 × Harga Satuan</span></div><div id="baris"></div><button class="btn soft sm" type="button" id="tambah-baris" style="align-self:flex-start">' + ic('add') + 'Tambah Baris Rincian</button>' +
        '<div class="card flat" style="padding:14px"><small class="muted bold tiny">PRATINJAU KETERANGAN AKUN</small><div id="ket" class="small" style="margin-top:4px"></div></div>' +
        '<div class="row between"><span class="muted small bold">SUBTOTAL AKUN ' + esc(a.kodeAkun) + '</span><span id="total" style="font-size:28px;font-weight:800;color:var(--violet-deep)" class="num"></span></div><div class="err" id="calc-err" style="color:var(--coral-ink);font-weight:600"></div>',
      tombol: [{ teks: 'Tutup', kelas: 'ghost', nilai: null }, {
        teks: 'Simpan ke Akun', ikon: 'save', aksi: (tutup, el) => {
          const isi = a.rincian.filter(r => r.uraian || r.vol1 || r.harga);
          const salah = isi.findIndex(r => !String(r.uraian || '').trim() || !(Number(r.vol1) > 0) || !(Number(r.vol2 === '' ? 1 : r.vol2) > 0) || !(Number(r.harga) > 0));
          if (!isi.length) { K.$('#calc-err', el).textContent = 'Isi minimal satu baris rincian.'; return false; }
          if (salah > -1) { K.$('#calc-err', el).textContent = 'Baris ' + (salah + 1) + ': isi uraian, volume, dan harga satuan lebih dari 0.'; K.$$('[data-r="' + salah + '"]', el).forEach(x => x.classList.add('bad')); return false; }
          a.rincian = isi.map(r => ({ uraian: String(r.uraian).trim(), vol1: Number(r.vol1), sat1: String(r.sat1 || '').trim(), vol2: r.vol2 === '' ? 1 : Number(r.vol2), sat2: String(r.sat2 || '').trim(), harga: Number(r.harga) }));
          if (!a.ketManual) a.keterangan = K.ketOtomatis(a);
          return a;
        }
      }],
      saatBuka: el => {
        const gambar = () => {
          K.$('#baris', el).innerHTML = hp
            ? '<div class="calc-m">' + a.rincian.map((r, i) => '<div class="calc-row" data-r="' + i + '"><input class="full" data-f="uraian" data-i="' + i + '" placeholder="Uraian (mis. Teknisi instalasi)" value="' + esc(r.uraian) + '"><input data-f="vol1" data-i="' + i + '" inputmode="decimal" placeholder="Vol 1" value="' + esc(r.vol1) + '"><input data-f="sat1" data-i="' + i + '" placeholder="Sat (org)" value="' + esc(r.sat1) + '"><input data-f="vol2" data-i="' + i + '" inputmode="decimal" placeholder="Vol 2" value="' + esc(r.vol2) + '"><input data-f="sat2" data-i="' + i + '" placeholder="Sat (hari)" value="' + esc(r.sat2) + '"><input class="full" data-f="harga" data-i="' + i + '" inputmode="numeric" placeholder="Harga satuan (Rp)" value="' + esc(r.harga) + '"><div class="full row between"><b class="num" data-j="' + i + '">' + K.rp(jumlahBaris(r)) + '</b><button class="btn rose xs" type="button" data-x="' + i + '">' + ic('close') + 'Hapus</button></div></div>').join('') + '</div>'
            : '<table class="calc"><thead><tr><th>Rincian item pekerjaan</th><th style="width:74px">Vol 1</th><th style="width:76px">Sat 1</th><th style="width:74px">Vol 2</th><th style="width:76px">Sat 2</th><th style="width:130px">Harga satuan (Rp)</th><th style="width:130px;text-align:right">Subtotal</th><th style="width:40px"></th></tr></thead><tbody>' +
            a.rincian.map((r, i) => '<tr data-r="' + i + '"><td><input data-f="uraian" data-i="' + i + '" placeholder="Mis. Teknisi instalasi PJU" value="' + esc(r.uraian) + '"></td><td><input class="n" data-f="vol1" data-i="' + i + '" inputmode="decimal" value="' + esc(r.vol1) + '"></td><td><input data-f="sat1" data-i="' + i + '" placeholder="org" value="' + esc(r.sat1) + '"></td><td><input class="n" data-f="vol2" data-i="' + i + '" inputmode="decimal" value="' + esc(r.vol2) + '"></td><td><input data-f="sat2" data-i="' + i + '" placeholder="hari" value="' + esc(r.sat2) + '"></td><td><input class="n" data-f="harga" data-i="' + i + '" inputmode="numeric" value="' + esc(r.harga) + '"></td><td class="jml" data-j="' + i + '">' + K.rp(jumlahBaris(r)) + '</td><td><button class="x" type="button" data-x="' + i + '" aria-label="Hapus baris">' + ic('close') + '</button></td></tr>').join('') + '</tbody></table>';
          hitung();
        };
        const hitung = () => {
          a.rincian.forEach((r, i) => { const j = K.$('[data-j="' + i + '"]', el); if (j) j.textContent = K.rp(jumlahBaris(r)); });
          K.$('#total', el).textContent = K.rp(totalAkun(a));
          K.$('#ket', el).textContent = K.ketOtomatis(a) || '—';
        };
        gambar();
        el.addEventListener('input', e => {
          const f = e.target.getAttribute('data-f'); if (!f) return;
          const i = +e.target.getAttribute('data-i');
          a.rincian[i][f] = ['vol1', 'vol2', 'harga'].indexOf(f) > -1 ? e.target.value.replace(/[^0-9.,]/g, '').replace(',', '.') : e.target.value;
          e.target.classList.remove('bad'); K.$('#calc-err', el).textContent = '';
          hitung();
        });
        K.$('#tambah-baris', el).addEventListener('click', () => { a.rincian.push({ uraian: '', vol1: '', sat1: '', vol2: 1, sat2: '', harga: '' }); gambar(); const ins = K.$$('[data-f="uraian"]', el); ins[ins.length - 1].focus(); });
        K.on(el, 'click', '[data-x]', (e, t) => { a.rincian.splice(+t.getAttribute('data-x'), 1); if (!a.rincian.length) a.rincian.push({ uraian: '', vol1: '', sat1: '', vol2: 1, sat2: '', harga: '' }); gambar(); });
      }
    });
  };

  /* ======================= DETAIL KASBON ======================= */
  const detailJalan = {};
  /** Detail masih segar: diambil < 15 dtk lalu dan versi datanya sama dengan ringkasan terbaru. */
  K.detailSegar = d => !!d && Date.now() - d._t < 15000 && (!d._ver || !K.s.snap || !K.s.snap.ver || d._ver === K.s.snap.ver);
  K.ambilDetail = function (no, paksa) {
    if (!paksa && K.detailSegar(K.s.detail[no])) return Promise.resolve(K.s.detail[no]);
    if (detailJalan[no]) return detailJalan[no]; // permintaan yang sama sedang berjalan: menumpang
    detailJalan[no] = K.api('kasbon.detail', { no }, { lengkap: true }).then(j => {
      const d = j.data;
      d._t = Date.now(); d._ver = (j.meta && j.meta.ver) || '';
      K.s.detail[no] = d;
      K.idb.set('kv', 'det:' + K.s.email + ':' + no, d);
      return d;
    }).finally(() => { delete detailJalan[no]; });
    return detailJalan[no];
  };
  K.prefetch = K.debounce(no => { if (!K.s.detail[no]) K.ambilDetail(no).catch(() => { }); }, 120);

  /** Alur v1.1: berakhir di Keuangan (setuju = dana cair + tanda terima ber-QR). Kasir menandatangani basah di kertas. */
  const URUT = ['PELAKSANA', 'KABAG', 'COST_CONTROL', 'DIRUT', 'KEUANGAN'];
  const LABEL = { PELAKSANA: 'Dibuat', KABAG: 'Diperiksa', COST_CONTROL: 'Diperiksa', DIRUT: 'Disetujui', KEUANGAN: 'Dicairkan', KASIR: 'Diketahui' };
  K.LABEL_TTD = LABEL; K.URUT_TTD = URUT;

  K.rute('kasbon/:no', function (p) {
    const no = p.no;
    const masih = K.penjaga();
    const k0 = K.ix.kasbon[no];
    const tampil = d => gambarDetail(d);
    const lokal = K.s.detail[no];
    if (lokal) tampil(lokal);
    else {
      K.pasang({ judul: no, kembali: '#/kasbon', html: '<div class="page-h"><div><div class="crumb"><a href="#/kasbon">Kasbon</a>' + ic('chevron_right') + 'Detail</div><h1>Kasbon Anggaran: ' + esc(no) + '</h1>' + (k0 ? '<p>' + esc(k0.pek) + ' · ' + K.chip(k0.status) + '</p>' : '') + '</div></div><div class="grid g4"><div class="sk" style="height:110px"></div><div class="sk" style="height:110px"></div><div class="sk" style="height:110px"></div><div class="sk" style="height:110px"></div></div><div class="sk" style="height:240px"></div>' });
      K.idb.get('kv', 'det:' + K.s.email + ':' + no).then(d => { if (d && masih() && !K.s.detail[no]) tampil(d); });
    }
    if (lokal && K.detailSegar(lokal)) return; // baru saja diambil (mis. ikut jawaban simpan): tidak perlu ke server
    K.ambilDetail(no, !!lokal).then(d => { if (masih() && K.hash(d) !== K.hash(lokal)) tampil(d); }).catch(e => { if (!lokal && masih()) K.pasang({ judul: no, kembali: '#/kasbon', html: '<div class="card">' + K.kosong('Tidak bisa memuat kasbon', e.message, '<a class="btn sm" style="margin-top:12px" href="#/kasbon">Kembali</a>') + '</div>' }); });
  }, { hidup: true, segar: true });

  function stepper(d) {
    const k = d.kasbon;
    const ttd = d.ttd.filter(t => t.putaran === k.put && t.jenis === 'KASBON');
    const sekarang = K.tahapPeran[k.status];
    const ditolak = k.status === 'DITOLAK' || k.status === 'REVISI';
    const tolakT = ditolak ? ttd.filter(t => t.keputusan === 'TOLAK' || t.keputusan === 'REVISI').pop() : null;
    return URUT.map((peran, i) => {
      const t = ttd.filter(x => x.peran === peran).pop();
      const skip = peran === 'DIRUT' && k.jalur !== 'DIREKSI';
      let kls = '', ikon = 'schedule', isi;
      if (skip) { kls = 'skip'; isi = '<small>Tidak diperlukan (≤ ' + K.rpS(K.pengaturan('AMBANG_DIRUT')) + ')</small>'; }
      else if (t) {
        kls = t.keputusan === 'TOLAK' || t.keputusan === 'REVISI' ? 'bad' : 'done'; ikon = kls === 'bad' ? 'cancel' : 'check_circle';
        isi = '<small>' + esc(t.nama) + '</small><small>' + esc(t.atasNama ? 'a.n. ' + K.PERAN_NAMA[t.atasNama] : (t.jabatan || K.PERAN_NAMA[peran])) + '</small>' + (t.catatan ? '<div class="note-q">"' + esc(t.catatan) + '"</div>' : '') +
          '<div class="qr-id">' + ic('qr_code_2') + esc(t.id.slice(0, 9)) + '</div><small>' + esc(K.tglJam(t.waktu)) + '</small>';
      } else if (peran === sekarang && !ditolak) { kls = 'now'; ikon = 'radio_button_checked'; isi = '<small>Menunggu ' + esc(K.PERAN_NAMA[peran]) + '</small>' + (d.bisa.putuskan ? '<button class="btn xs" type="button" data-aksi="setuju" style="margin-top:8px">' + ic(peran === 'KEUANGAN' ? 'payments' : 'draw') + (peran === 'KEUANGAN' ? 'Setujui &amp; Cairkan' : 'Beri TTD QR') + '</button>' : ''); }
      else isi = '<small>Antrean</small>';
      return '<div class="step ' + kls + '"><div class="k">Tahap 0' + (i + 1) + (kls === 'now' ? ' · AKTIF' : '') + ic(ikon) + '</div><b>' + LABEL[peran] + ' ' + (peran === 'PELAKSANA' ? '' : '') + '</b><small style="color:var(--ink);font-weight:700">' + esc(K.PERAN_NAMA[peran]) + '</small>' + isi + '</div>';
    }).join('') + (tolakT ? '' : '');
  }

  function gambarDetail(d) {
    const k = d.kasbon, b = d.bisa, no = k.no;
    const sisaCair = k.setuju - d.pencairan.filter(x => x.status !== 'BATAL').reduce((s, x) => s + x.nominal, 0);
    const tercatat = d.pengeluaran.reduce((s, e) => s + e.nominal, 0);
    const ttdTerakhir = d.ttd.concat(d.laporan ? d.laporan.ttd || [] : []).sort((a, b) => a.waktu < b.waktu ? -1 : 1).pop();
    const rap = d.rap;
    const koreksi = b.koreksi;
    const keuTahap = b.putuskan && b.peranTahap === 'KEUANGAN';
    const urlTT = tt => '#/cetak/tt/' + encodeURIComponent(no) + '/' + encodeURIComponent(tt);
    const aktifCair = d.pencairan.filter(x => x.status !== 'BATAL');
    const tahapAkhir = aktifCair.reduce((m, x) => !m || x.tahapKe > m.tahapKe ? x : m, null);
    const pctCair = k.setuju ? Math.round(k.cair / k.setuju * 100) : 0;

    // tabel akun
    const barisAkun = d.akun.map(a => {
      const r = rap ? (rap[a.kodeAkun] || { rap: 0, terpakai: 0 }) : null;
      const pakai = r ? r.terpakai + a.disetujui : 0;
      const pct = r && r.rap ? Math.round(pakai / r.rap * 100) : null;
      const status = r ? (!r.rap ? '<span class="chip c-tolak">Tanpa RAP</span>' : pct > 100 ? '<span class="chip c-tolak">Over ' + pct + '%</span>' : pct >= 90 ? '<span class="chip c-tunggu">Waspada ' + pct + '%</span>' : '<span class="chip c-selesai">Aman ' + pct + '%</span>') : '';
      const dikoreksi = a.disetujui !== a.pengajuan;
      return '<tr class="' + (r && pct > 100 ? 'over' : '') + '"><td data-l="Akun"><a class="link-btn mono" data-rinci="' + esc(a.kodeAkun) + '">' + esc(a.kodeAkun) + '</a><div class="bold">' + esc(a.namaAkun) + '</div><div class="small muted">' + esc(a.keterangan || '') + '</div><div class="rinci" data-rinci-isi="' + esc(a.kodeAkun) + '" hidden><table class="tbl" style="margin-top:8px;font-size:12px"><tbody>' + a.rincian.map(x => '<tr><td>' + esc(x.uraian) + '</td><td class="r">' + K.fmtAngka(x.vol1) + ' ' + esc(x.sat1 || '') + ' × ' + K.fmtAngka(x.vol2) + ' ' + esc(x.sat2 || '') + '</td><td class="rp">@' + K.rp(x.harga) + '</td><td class="rp">' + K.rp(x.jumlah) + '</td></tr>').join('') + '</tbody></table></div></td>' +
        '<td class="rp" data-l="Diajukan">' + K.rp(a.pengajuan) + '</td>' +
        '<td class="rp" data-l="Disetujui">' + (koreksi ? '<div class="money" style="min-width:150px"><span>Rp</span><input class="inp" data-koreksi="' + esc(a.kodeAkun) + '" data-maks="' + a.pengajuan + '" inputmode="numeric" value="' + K.rp(a.disetujui, false) + '"></div>' : (dikoreksi ? '<div class="strike">' + K.rp(a.pengajuan) + '</div>' : '') + '<span style="color:' + (dikoreksi ? 'var(--amber-ink)' : 'var(--violet-deep)') + '">' + K.rp(a.disetujui) + '</span>' + (dikoreksi ? '<div><span class="chip c-tunggu">' + K.rpS(a.disetujui - a.pengajuan) + '</span></div>' : '')) + '</td>' +
        (rap ? '<td class="rp" data-l="Batas RAP"><div class="small muted">Pagu ' + K.rp(r.rap) + '</div><div class="bar ' + (pct > 100 ? 'coral' : pct >= 90 ? 'amber' : 'green') + '" style="margin-top:6px"><i style="width:' + Math.min(100, pct || 0) + '%"></i></div><div class="tiny muted">Terpakai lain ' + K.rpS(r.terpakai) + '</div></td><td data-l="Status">' + status + '</td>' : '') + '</tr>';
    }).join('');
    const tabelAkun = '<div class="card"><div class="card-h"><div><h2>Rincian Akun' + (rap ? ' &amp; Evaluasi RAP' : '') + '</h2><p>' + (rap ? 'Pemeriksaan batas pagu anggaran proyek ' + esc(k.prj) : 'Klik kode akun untuk melihat rincian kalkulator') + '</p></div><span class="chip outline">' + d.akun.length + ' akun</span></div><div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Kode &amp; uraian akun</th><th class="rp">Diajukan</th><th class="rp">Disetujui</th>' + (rap ? '<th class="rp">Batas RAP</th><th>Status deviasi</th>' : '') + '</tr></thead><tbody>' + barisAkun +
      '<tr class="tot"><td>Total</td><td class="rp">' + K.rp(k.aju) + '</td><td class="rp" id="tot-setuju">' + K.rp(k.setuju) + '</td>' + (rap ? '<td></td><td class="small">Efisiensi ' + (k.aju ? ((k.setuju - k.aju) / k.aju * 100).toFixed(1).replace('.', ',') : 0) + '%</td>' : '') + '</tr></tbody></table></div></div>';

    // keputusan
    const keputusan = b.putuskan ? '<div class="card" style="border:2px solid var(--violet-200)"><div class="decision"><span class="tile butter" style="width:48px;height:48px;border-radius:16px;display:grid;place-items:center">' + ic('gavel') + '</span><div class="t"><h3 style="margin:0;font-size:17px">Keputusan ' + esc(K.PERAN_NAMA[b.peranTahap]) + '</h3><p class="small muted" style="margin:2px 0 0">' + (koreksi ? 'Anda bisa mengoreksi nilai disetujui per akun di tabel. ' : '') + 'Nilai saat ini ' + K.rp(k.setuju) + '.' + (keuTahap ? ' Persetujuan Keuangan sekaligus <b>mencairkan dana</b> dan menerbitkan tanda terima ber-QR.' : '') + '</p></div>' +
      '<button class="btn ghost" type="button" data-aksi="revisi">' + ic('undo') + 'Kembalikan Revisi</button><button class="btn rose" type="button" data-aksi="tolak">' + ic('block') + 'Tolak</button><button class="btn" type="button" data-aksi="setuju">' + ic(keuTahap ? 'payments' : 'draw') + (keuTahap ? 'Setujui &amp; Cairkan' : 'Setujui &amp; TTD QR') + '</button></div></div>' : '';

    // pencairan
    const adaCair = d.pencairan.length || b.catatCair;
    const kartuCair = adaCair ? '<div class="card" id="kartu-cair"><div class="card-h"><div><h2>Pencairan &amp; Tanda Terima</h2><p>Keuangan mencairkan dana (penuh atau bertahap). Cetak tanda terima, lalu Kasir dan pengaju menandatanganinya saat uang diserahkan.</p></div>' + (b.catatCair ? '<button class="btn sm" type="button" data-aksi="catat-cair">' + ic('payments') + (aktifCair.length ? 'Cairkan Tahap Berikutnya' : 'Cairkan') + '</button>' : '') + '</div>' +
      '<div class="row between small" style="margin-bottom:10px"><span>Dicairkan <b>' + K.rp(k.cair) + '</b> dari ' + K.rp(k.setuju) + '</span><span class="muted">Belum dicairkan ' + K.rp(Math.max(0, k.setuju - k.cair)) + '</span></div><div class="bar" style="margin-bottom:14px"><i style="width:' + pctCair + '%"></i></div>' +
      (d.pencairan.length ? '<div class="list">' + d.pencairan.map(c => '<div class="entry tt-row"><span class="tile ' + (c.status === 'DISERAHKAN' ? 'mint' : c.status === 'BATAL' ? 'rose' : 'butter') + '" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">' + ic(c.status === 'DISERAHKAN' ? 'check' : c.status === 'BATAL' ? 'close' : 'hourglass_top') + '</span><div class="t"><b>Tahap ' + c.tahapKe + ' · ' + K.rp(c.nominal) + '</b><small>' + esc(K.tgl(c.tanggal)) + ' · ' + esc(c.metode === 'TUNAI' ? 'Tunai' : 'Transfer') + (c.status === 'DISERAHKAN' ? ' · dicairkan' : c.status === 'BATAL' ? ' · dibatalkan' : ' · menunggu dituntaskan (data lama)') + (c.catatan ? ' · ' + esc(c.catatan) : '') + '</small>' + (c.noTT ? '<small class="mono">' + ic('receipt_long') + ' ' + esc(c.noTT) + '</small>' : '') + '</div>' +
        (c.bukti.length ? '<span class="thumb" data-foto="' + esc(c.bukti[0]) + '"><img data-berkas="' + esc(c.bukti[0]) + '" alt=""></span>' : '') +
        (c.noTT ? '<a class="btn sm ' + (c.status === 'BATAL' ? 'ghost' : 'soft') + '" href="' + urlTT(c.noTT) + '">' + ic('print') + 'Tanda Terima</a>' : '') +
        (c.status === 'DICATAT' && b.serahkan ? '<button class="btn sm mint" type="button" data-serah="' + esc(c.id) + '">' + ic('task_alt') + 'Tuntaskan</button>' : '') +
        (b.batalCair && (c.status === 'DICATAT' || (c.status === 'DISERAHKAN' && tahapAkhir && tahapAkhir.id === c.id)) ? '<button class="btn xs ghost" type="button" data-batal-cair="' + esc(c.id) + '" data-st="' + esc(c.status) + '">Batal</button>' : '') + '</div>').join('') + '</div>' : '<p class="muted small" style="margin:0">Belum ada pencairan.</p>') + '</div>' : '';

    // pengeluaran
    const adaKeluar = d.pengeluaran.length || b.catatPengeluaran;
    const kartuKeluar = adaKeluar ? '<div class="card"><div class="card-h"><div><h2>Catatan Pengeluaran</h2><p>Dana di tangan ' + K.rp(k.cair - tercatat) + ' · tercatat ' + K.rp(tercatat) + ' dari ' + K.rp(k.cair) + '</p></div><div class="row">' + (d.pengeluaran.some(e => e.nk) ? '<a class="btn sm ghost" href="#/cetak/nk/' + encodeURIComponent(no) + '">' + ic('print') + 'Nota Kontan</a>' : '') + (b.catatPengeluaran ? '<a class="btn sm" href="#/catat/' + encodeURIComponent(no) + '">' + ic('photo_camera') + 'Catat</a>' : '') + (b.kirimLaporan ? '<a class="btn sm soft" href="#/realisasi/' + encodeURIComponent(no) + '">' + ic('receipt_long') + 'Laporan</a>' : '') + '</div></div>' +
      (d.pengeluaran.length ? '<div class="list">' + d.pengeluaran.map(e => '<div class="entry">' + (e.bukti[0] ? '<span class="thumb" data-foto="' + esc(e.bukti[0]) + '"><img data-berkas="' + esc(e.bukti[0]) + '" alt=""></span>' : '<span class="thumb">' + ic('receipt') + '</span>') + '<div class="t"><b>' + esc(e.uraian) + '</b><small>' + esc(K.tgl(e.tgl)) + ' · ' + esc(e.kodeAkun) + ' ' + esc(K.namaAkun(e.kodeAkun)) + (e.noNota ? ' · ' + esc(e.noNota) : '') + '</small><small>' + (e.nk ? '<span class="chip c-nk">Nota Kontan' + (e.nk.status !== 'MENUNGGU' ? ' · ' + esc(e.nk.status) : '') + '</span> ' : '') + (e.tanpaPengajuan ? '<span class="chip c-revisi">Tanpa pengajuan</span> ' : '') + (e.status === 'TERKUNCI' ? '<span class="chip">' + ic('lock') + ' Terkunci</span>' : '') + '</small></div><b class="num">' + K.rp(e.nominal) + '</b>' + (e.status === 'DRAF' && b.catatPengeluaran ? '<a class="icon-btn" href="#/catat/' + encodeURIComponent(no) + '/' + esc(e.id) + '" aria-label="Ubah">' + ic('edit') + '</a>' : '') + '</div>').join('') + '</div>'
        : K.kosong('Belum ada pengeluaran', 'Catat setiap belanja beserta foto notanya segera setelah transaksi.')) + '</div>' : '';

    // laporan realisasi
    let kartuLap = '';
    if (d.laporan) {
      const L = d.laporan;
      const nkEntri = d.pengeluaran.filter(e => e.nk && e.noLaporan === L.no);
      const ccPutus = b.putuskanLaporan && b.peranLaporan === 'COST_CONTROL';
      kartuLap = '<div class="card" id="kartu-lap"><div class="card-h"><div><h2>Laporan Realisasi ' + esc(L.no) + '</h2><p>Dikirim ' + esc(K.tgl(L.tgl)) + ' · putaran ' + L.putaran + '</p></div><div class="row">' + K.chipLap(L.status) + '<a class="btn sm ghost" href="#/cetak/realisasi/' + encodeURIComponent(no) + '">' + ic('print') + 'Cetak</a></div></div>' +
        '<div class="grid g4 keep2" style="margin-bottom:14px"><div class="mini" style="background:var(--lilac)"><small>Dicairkan</small><b>' + K.rp(L.dicairkan) + '</b></div><div class="mini" style="background:var(--sky)"><small>Realisasi</small><b>' + K.rp(L.realisasi) + '</b></div><div class="mini" style="background:var(--mint)"><small>Diterima</small><b>' + (L.diterima === null ? '—' : K.rp(L.diterima)) + '</b></div><div class="mini" style="background:' + (L.netto > 0 ? 'var(--butter)' : 'var(--rose)') + '"><small>' + (L.netto === null ? 'Selisih netto' : L.netto > 0 ? 'Sisa dikembalikan' : L.netto < 0 ? 'Kekurangan bayar' : 'Selisih netto') + '</small><b>' + (L.netto === null ? '—' : K.rp(Math.abs(L.netto))) + '</b></div></div>' +
        '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Akun</th><th class="rp">Disetujui</th><th class="rp">Realisasi</th><th class="rp">Selisih</th><th>Penjelasan</th></tr></thead><tbody>' + L.akun.map(a => '<tr class="' + (a.selisih < 0 ? 'over' : '') + '"><td data-l="Akun"><span class="mono bold">' + esc(a.kodeAkun) + '</span> ' + esc(K.namaAkun(a.kodeAkun)) + '</td><td class="rp" data-l="Disetujui">' + K.rp(a.disetujui) + '</td><td class="rp" data-l="Realisasi">' + K.rp(a.realisasi) + '</td><td class="rp" data-l="Selisih" style="color:' + (a.selisih < 0 ? 'var(--coral-ink)' : 'var(--green-ink)') + '">' + K.rp(a.selisih) + '</td><td data-l="Penjelasan" class="small">' + esc(a.penjelasan || '') + '</td></tr>').join('') + '</tbody></table></div>' +
        (nkEntri.length ? '<h3 style="font-size:15px;margin:18px 0 8px">Nota Kontan Pengganti (' + nkEntri.length + ')</h3><div class="list">' + nkEntri.map(e => '<div class="entry" style="flex-wrap:wrap">' + (e.bukti[0] ? '<span class="thumb" data-foto="' + esc(e.bukti[0]) + '"><img data-berkas="' + esc(e.bukti[0]) + '" alt=""></span>' : '') + '<div class="t"><b>' + esc(e.nk.no) + ' · ' + K.rp(e.nominal) + '</b><small>' + esc(K.ALASAN_NK[e.nk.alasan] || e.nk.alasan) + ' · ' + esc(e.nk.penjual) + '</small><small>"' + esc(e.nk.keterangan) + '"</small>' + (e.nk.catatan ? '<small style="color:var(--coral-ink)">CC: ' + esc(e.nk.catatan) + '</small>' : '') + '</div>' +
          (ccPutus ? '<div class="row" data-nk="' + esc(e.nk.no) + '"><div class="seg"><button type="button" data-nkv="DITERIMA" class="' + (e.nk.status === 'DITERIMA' ? 'on' : '') + '">Terima</button><button type="button" data-nkv="DITOLAK" class="' + (e.nk.status === 'DITOLAK' ? 'on' : '') + '">Tolak</button></div><input class="inp" data-nkc placeholder="Catatan (wajib bila ditolak)" style="min-width:200px;flex:1" value="' + esc(e.nk.catatan || '') + '"></div>' : '<span class="chip ' + (e.nk.status === 'DITERIMA' ? 'c-selesai' : e.nk.status === 'DITOLAK' ? 'c-tolak' : 'c-tunggu') + '">' + esc(e.nk.status) + '</span>') + '</div>').join('') + '</div>' : '') +
        (b.putuskanLaporan ? '<div class="decision" style="margin-top:16px"><div class="t"><b>Keputusan ' + esc(K.PERAN_NAMA[b.peranLaporan]) + '</b><div class="small muted">' + (ccPutus ? 'Verifikasi bukti nota dan putuskan setiap nota kontan.' : b.peranLaporan === 'KEUANGAN' ? 'Tahap terakhir: kasbon selesai' + (L.netto ? ' dan tanda terima ' + (L.netto > 0 ? 'pengembalian sisa ' : 'kekurangan bayar ') + K.rp(Math.abs(L.netto)) + ' diterbitkan.' : '.') : 'Mengetahui laporan realisasi.') + '</div></div><button class="btn ghost" type="button" data-aksi="lap-revisi">' + ic('undo') + 'Kembalikan</button><button class="btn" type="button" data-aksi="lap-setuju">' + ic(b.peranLaporan === 'KEUANGAN' ? 'task_alt' : 'draw') + (b.peranLaporan === 'KEUANGAN' ? 'Setujui &amp; Selesaikan' : 'Setujui &amp; TTD QR') + '</button></div>' : '') +
        (b.selesaikan ? '<div class="note warn" style="margin-top:16px">' + ic('sync_alt') + '<div style="flex:1"><b>Penyelesaian selisih (data lama)</b>' + (L.netto > 0 ? 'Pengembalian sisa ' + K.rp(L.netto) + ' dari pelaksana.' : 'Kekurangan ' + K.rp(-L.netto) + ' dibayar ke pelaksana.') + ' Selesaikan untuk menerbitkan tanda terima.</div><button class="btn sm" type="button" data-aksi="selesaikan">' + ic('task_alt') + 'Selesaikan</button></div>' : '') +
        (d.penyelesaian.length ? '<div class="note ok" style="margin-top:16px;align-items:center">' + ic('verified') + '<div style="flex:1"><b>' + (d.penyelesaian[0].jenis === 'PENGEMBALIAN_SISA' ? 'Sisa dikembalikan' : 'Kekurangan dibayar') + ' ' + K.rp(d.penyelesaian[0].nominal) + '</b>' + esc(K.tgl(d.penyelesaian[0].tanggal)) + (d.penyelesaian[0].metode ? ' · ' + (d.penyelesaian[0].metode === 'TUNAI' ? 'Tunai' : 'Transfer') : '') + (d.penyelesaian[0].noTT ? ' · <span class="mono">' + esc(d.penyelesaian[0].noTT) + '</span>' : '') + (d.penyelesaian[0].catatan ? ' · ' + esc(d.penyelesaian[0].catatan) : '') + '</div>' + (d.penyelesaian[0].noTT ? '<a class="btn sm soft" href="' + urlTT(d.penyelesaian[0].noTT) + '">' + ic('print') + 'Tanda Terima</a>' : '') + (d.penyelesaian[0].bukti[0] ? '<span class="thumb" data-foto="' + esc(d.penyelesaian[0].bukti[0]) + '"><img data-berkas="' + esc(d.penyelesaian[0].bukti[0]) + '" alt=""></span>' : '') + '</div>' : '') + '</div>';
    } else if (b.kirimLaporan) {
      kartuLap = '<div class="banner"><div class="art">' + ic('receipt_long') + '</div><div class="txt"><b>Laporan realisasi</b><p>Jatuh tempo ' + esc(K.tgl(k.tempo)) + '. Rekap per akun dibuat otomatis dari catatan pengeluaran Anda.</p></div><a class="btn" href="#/realisasi/' + encodeURIComponent(no) + '">Buat Laporan ' + ic('arrow_forward') + '</a></div>';
    }

    // samping: QR + log
    const qr = ttdTerakhir ? '<div class="card"><div class="card-h"><h3>' + ic('verified_user') + ' Validasi Sertifikat QR</h3><span class="chip c-selesai">Resmi</span></div><div class="qrbox"><div class="qr">' + K.qrSvg(K.urlVerifikasi(ttdTerakhir)) + '</div><b class="small mono">ID: ' + esc(ttdTerakhir.id) + '</b><span class="tiny muted">Pindai untuk verifikasi keaslian. ' + esc(ttdTerakhir.tahap) + ' oleh ' + esc(ttdTerakhir.nama) + '</span><a class="link-btn small" href="' + esc(K.urlVerifikasi(ttdTerakhir)) + '" target="_blank" rel="noopener">Buka halaman verifikasi ' + ic('open_in_new') + '</a></div></div>' : '';
    const semuaTtd = d.ttd.concat(d.laporan ? d.laporan.ttd || [] : []).sort((a, b) => a.waktu < b.waktu ? -1 : a.waktu > b.waktu ? 1 : 0);
    const log = '<div class="card"><div class="card-h"><h3>Log Aktivitas</h3></div><div class="timeline">' + (semuaTtd.length ? semuaTtd.slice().reverse().map(t => '<div class="ev ' + (t.keputusan === 'REVISI' ? 'rev' : t.keputusan === 'TOLAK' ? 'tol' : t.keputusan === 'DIBUAT' ? 'buat' : '') + '"><div><b>' + esc((t.jenis === 'LAPORAN' ? 'Laporan · ' : '') + t.tahap + ' ' + K.PERAN_NAMA[t.peran] + ' — ' + t.keputusan) + '</b><small>' + esc(K.tglJam(t.waktu)) + ' · ' + esc(t.nama) + (t.atasNama ? ' (a.n. ' + esc(K.PERAN_NAMA[t.atasNama]) + ')' : '') + '</small>' + (t.catatan ? '<small>“' + esc(t.catatan) + '”</small>' : '') + '</div></div>').join('') : '<p class="muted small" style="margin:0">Belum ada tanda tangan. Draf belum dikirim.</p>') + '</div></div>';
    const perhatian = k.jalur === 'DIREKSI' && k.status === 'MENUNGGU_DIRUT' ? '<div class="card" style="background:var(--violet-deep);color:#fff;border:0"><b class="small" style="letter-spacing:.06em">' + ic('info') + ' PERHATIAN DIREKTUR</b><p style="margin:10px 0 0;font-size:14px">Pengajuan ini melebihi ambang ' + K.rp(K.pengaturan('AMBANG_DIRUT')) + '. Persetujuan Anda membuka akses pencairan sebesar <b>' + K.rp(k.setuju) + '</b>.</p></div>' : '';

    const aksiUtama = b.kirim ? '<a class="btn ghost" href="#/ubah/' + encodeURIComponent(no) + '">' + ic('edit') + 'Ubah Draf</a><button class="btn" type="button" data-aksi="kirim">' + ic('send') + 'Kirim &amp; TTD</button>'
      : b.putuskan ? '<button class="btn" type="button" data-aksi="setuju">' + ic(keuTahap ? 'payments' : 'verified_user') + (keuTahap ? 'Setujui &amp; Cairkan' : 'Tanda Tangani QR Sekarang') + '</button>'
        : b.catatCair ? '<button class="btn" type="button" data-aksi="catat-cair">' + ic('payments') + 'Cairkan ' + K.rpS(Math.max(0, sisaCair)) + '</button>'
        : b.catatPengeluaran ? '<a class="btn" href="#/catat/' + encodeURIComponent(no) + '">' + ic('photo_camera') + 'Catat Pengeluaran</a>' : '';

    const html = '<div class="page-h"><div><div class="crumb"><a href="#/kasbon">Kasbon</a>' + ic('chevron_right') + 'Persetujuan berjenjang' + (k.jalur === 'DIREKSI' ? ' <span class="chip c-telat">Jalur Direksi &gt; ' + K.rpS(K.pengaturan('AMBANG_DIRUT')) + '</span>' : '') + '</div><h1>Kasbon Anggaran: <span class="mono" style="font-size:.8em">' + esc(no) + '</span></h1></div><div class="row"><a class="btn ghost" href="#/cetak/pengajuan/' + encodeURIComponent(no) + '">' + ic('print') + 'Cetak A4</a>' + aksiUtama + '</div></div>' +
      '<div class="card"><div class="row" style="gap:8px"><span class="pill-info plain">' + ic('apartment') + esc(K.namaPt(k.pt)) + '</span><span class="pill-info">' + ic('engineering') + esc((k.prj ? k.prj + ' – ' : 'Non-proyek – ') + k.pek) + '</span><span class="pill-info">' + ic('person') + 'Pemohon: ' + esc(k.nmPem || k.pem) + '</span><span class="pill-info plain">' + ic('event') + 'Diajukan: ' + esc(k.tgl ? K.tgl(k.tgl) : 'belum') + '</span><span class="pill-info plain">' + ic('date_range') + esc(k.jenis === 'PROYEK' ? 'Periode ' + K.bulan(k.mulai.slice(0, 7)) : K.tgl(k.mulai) + ' – ' + K.tgl(k.selesai)) + '</span>' + (k.tempo ? '<span class="pill-info plain" style="' + (K.lewatTempo(k) ? 'color:var(--coral-ink)' : '') + '">' + ic('schedule') + 'Tempo laporan: ' + esc(K.tgl(k.tempo)) + '</span>' : '') + K.chip(k.status) + '</div>' +
      (k.cat ? '<div class="note" style="margin-top:12px">' + ic('sticky_note_2') + '<div>' + esc(k.cat) + '</div></div>' : '') +
      '<div class="grid g4 keep2" style="margin-top:16px"><div class="mini" style="background:var(--lilac)"><small>Total diajukan ' + ic('description') + '</small><b>' + K.rp(k.aju) + '</b><span>' + d.akun.length + ' akun · ' + d.akun.reduce((s, a) => s + a.rincian.length, 0) + ' rincian</span></div>' +
      '<div class="mini" style="background:var(--butter)"><small>Nilai disetujui ' + ic('verified') + '</small><b>' + K.rp(k.setuju) + '</b><span>' + (k.setuju !== k.aju ? 'Koreksi ' + K.rp(k.setuju - k.aju) : 'Tanpa koreksi') + '</span></div>' +
      '<div class="mini" style="background:var(--mint)"><small>Total dicairkan ' + ic('payments') + '</small><b>' + K.rp(k.cair) + '</b><div class="bar green"><i style="width:' + pctCair + '%"></i></div><span>' + pctCair + '% dari disetujui</span></div>' +
      '<div class="mini" style="background:var(--sky)"><small>Dilaporkan ' + ic('hourglass_top') + '</small><b>' + K.rp(d.laporan ? d.laporan.realisasi : 0) + '</b><span>' + (d.laporan ? K.STATUS_LAP[d.laporan.status][0] : 'Tercatat ' + K.rp(tercatat)) + '</span></div></div></div>' +
      '<div class="card"><div class="card-h"><div><h2>Progres Persetujuan Bertingkat</h2><p>Alur otorisasi 5 tahap, berakhir di Keuangan (setuju = dana cair)' + (k.put > 1 ? ' · putaran ' + k.put : '') + '</p></div><span class="chip c-selesai">' + ic('verified') + ' HMAC-SHA256</span></div><div class="steps">' + stepper(d) + '</div></div>' +
      '<div class="grid g-side"><div class="stack">' + tabelAkun + keputusan + kartuCair + kartuKeluar + kartuLap + '</div><div class="stack">' + perhatian + qr + log + '</div></div>';

    K.pasang({
      judul: no, supra: 'DETAIL KASBON', kembali: '#/kasbon', html, tetapGulir: K.saatIni._dGambar === no,
      init: el => {
        K.saatIni._dGambar = no;
        K.on(el, 'click', '[data-rinci]', (e, t) => { const x = K.$('[data-rinci-isi="' + t.getAttribute('data-rinci') + '"]', el); x.hidden = !x.hidden; });
        K.on(el, 'click', '[data-foto]', (e, t) => K.lihatBerkas(t.getAttribute('data-foto')));
        K.$$('[data-koreksi]', el).forEach(inp => inp.addEventListener('input', () => {
          const v = Math.min(K.angka(inp.value), +inp.getAttribute('data-maks'));
          inp.value = v ? K.rp(v, false) : '';
          const tot = K.$$('[data-koreksi]', el).reduce((s, x) => s + K.angka(x.value), 0);
          K.$('#tot-setuju', el).textContent = K.rp(tot);
        }));
        K.on(el, 'click', '[data-nkv]', (e, t) => { K.$$('[data-nkv]', t.parentNode).forEach(x => x.classList.remove('on')); t.classList.add('on'); });
        K.on(el, 'click', '[data-aksi]', (e, t) => aksiDetail(t.getAttribute('data-aksi'), d, el, t));
        K.on(el, 'click', '[data-serah]', (e, t) => K.serahkanDana(d, t.getAttribute('data-serah')));
        K.on(el, 'click', '[data-batal-cair]', async (e, t) => {
          const id = t.getAttribute('data-batal-cair'), lama = t.getAttribute('data-st') === 'DICATAT';
          const c = d.pencairan.find(x => x.id === id) || {};
          const alasan = await mintaCatatan('Batalkan pencairan tahap ' + c.tahapKe, lama ? 'Alasan pembatalan (opsional)' : 'Alasan pembatalan. Tanda terima ' + (c.noTT || '') + ' akan ditandai DIBATALKAN saat QR-nya dipindai.', !lama);
          if (alasan === null) return;
          try {
            const ok = lama ? await K.api('pencairan.batal', { id, alasan }, { tulis: true, sesudah: K.sesudahUntuk(no) })
              : await K.mintaPin('Batalkan pencairan', 'Batalkan tahap ' + c.tahapKe + ' sebesar <b>' + K.rp(c.nominal) + '</b>. Minta kembali lembar tanda terima yang sudah dicetak.', pin => K.api('pencairan.batal', { id, alasan, pin }, { tulis: true, sesudah: K.sesudahUntuk(no) }));
            if (ok) { K.toast('Tahap pencairan dibatalkan.', 'ok'); muatUlang(no); }
          } catch (er) { K.galat(er); }
        });
      }
    });
  }

  function muatUlang(no) {
    const d0 = K.s.detail[no];
    if (d0 && d0._sesudah && Date.now() - d0._sesudah < 5000) { // detail & ringkasan terbaru sudah ikut jawaban simpan (_sesudah)
      d0._sesudah = 0;
      if (K.saatIni.rute && K.saatIni.rute.pola.join('/') === 'kasbon/:no' && K.saatIni.params.no === no) gambarDetail(d0);
      return;
    }
    delete K.s.detail[no]; K.sinkron(true);
    if (!(K.saatIni.rute && K.saatIni.rute.pola.join('/') === 'kasbon/:no' && K.saatIni.params.no === no)) return;
    const masih = K.penjaga();
    K.ambilDetail(no, true).then(d => { if (masih()) gambarDetail(d); }).catch(K.galat);
  }
  K.muatUlangDetail = muatUlang;

  function mintaCatatan(judul, label, wajib) {
    return K.modal({
      judul, ikon: 'edit_note', isi: '<div class="field"><label for="cat-in">' + esc(label) + '</label><textarea id="cat-in" maxlength="500"></textarea><span class="err" id="cat-err"></span></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, { teks: 'Lanjut', aksi: (t, el) => { const v = K.$('#cat-in', el).value.trim(); if (wajib && v.length < 5) { K.$('#cat-err', el).textContent = 'Tulis minimal 5 karakter.'; return false; } return v || ' '; } }]
    }).then(v => v === null ? null : String(v).trim());
  }
  K.mintaCatatan = mintaCatatan;

  async function aksiDetail(aksi, d, el) {
    const k = d.kasbon, no = k.no;
    try {
      if (aksi === 'kirim') {
        const ok = await K.mintaPin('Kirim & tanda tangani', 'Kirim pengajuan ' + K.rp(k.aju) + ' ke Kabag.', pin => K.api('kasbon.kirim', { no, pin }, { tulis: true, sesudah: K.sesudahUntuk(no) }));
        if (ok) { K.toast('Pengajuan terkirim.', 'ok'); muatUlang(no); }
      } else if (aksi === 'setuju' || aksi === 'revisi' || aksi === 'tolak') {
        if (!d.bisa.putuskan) return;
        let catatan = '';
        if (aksi !== 'setuju') { catatan = await mintaCatatan(aksi === 'revisi' ? 'Kembalikan untuk revisi' : 'Tolak pengajuan', aksi === 'revisi' ? 'Apa yang perlu diperbaiki pemohon?' : 'Alasan penolakan', true); if (catatan === null) return; }
        const koreksi = {};
        K.$$('[data-koreksi]', el).forEach(inp => { const kode = inp.getAttribute('data-koreksi'); const a = d.akun.find(x => x.kodeAkun === kode); const v = K.angka(inp.value); if (a && v !== a.disetujui) koreksi[kode] = v; });
        const total = d.akun.reduce((s, a) => s + (koreksi[a.kodeAkun] !== undefined ? koreksi[a.kodeAkun] : a.disetujui), 0);
        const kata = { setuju: 'Setujui', revisi: 'Kembalikan', tolak: 'Tolak' }[aksi];
        // Keuangan = tahap terakhir: setuju sekaligus mencairkan
        let cair = null;
        if (aksi === 'setuju' && d.bisa.peranTahap === 'KEUANGAN') {
          cair = await K.formCair({ judul: 'Setujui & Cairkan', sub: esc(no) + ' · ' + esc(k.nmPem) + ' · disetujui ' + K.rp(total), sisa: total, bolehTunda: true });
          if (!cair) return;
          if (cair.tunda) cair = null;
        }
        const ket = kata + ' kasbon ' + esc(no) + (aksi === 'setuju' ? ' dengan nilai <b>' + K.rp(total) + '</b>' + (Object.keys(koreksi).length ? ' (dikoreksi)' : '') : '') + '.' +
          (cair ? '<br>Dana dicairkan <b>' + K.rp(cair.nominal) + '</b> (' + (cair.metode === 'TUNAI' ? 'tunai' : 'transfer') + ')' + (cair.nominal < total ? ', sisa ' + K.rp(total - cair.nominal) + ' dicairkan nanti' : '') + '.' : '');
        const ok = await K.mintaPin(cair ? 'Setujui & cairkan' : kata + ' & tanda tangani', ket,
          pin => K.api('kasbon.putuskan', { no, keputusan: aksi === 'setuju' ? 'SETUJU' : aksi === 'revisi' ? 'REVISI' : 'TOLAK', catatan, pin, disetujui: koreksi, cair: cair || undefined }, { tulis: true, sesudah: K.sesudahUntuk(no) }));
        if (ok) {
          K.toast(ok.cair ? 'Disetujui & dana dicairkan ' + K.rp(ok.cair.nominal) + '.' : aksi === 'setuju' ? 'Disetujui & ditandatangani. Status: ' + (K.STATUS[ok.status] || [ok.status])[0] : 'Keputusan tersimpan.', 'ok');
          muatUlang(no);
          if (ok.cair) K.tawarCetakTT(no, ok.cair.noTandaTerima, ok.cair.nominal, 'CAIR');
        }
      } else if (aksi === 'catat-cair') {
        K.catatPencairan(k, d);
      } else if (aksi === 'lap-setuju' || aksi === 'lap-revisi') {
        const L = d.laporan;
        let catatan = '';
        if (aksi === 'lap-revisi') { catatan = await mintaCatatan('Kembalikan laporan', 'Apa yang perlu diperbaiki?', true); if (catatan === null) return; }
        const nk = {};
        let kurang = '';
        K.$$('[data-nk]', el).forEach(w => {
          const on = K.$('[data-nkv].on', w);
          const cat = K.$('[data-nkc]', w).value.trim();
          if (!on) kurang = kurang || w.getAttribute('data-nk');
          else if (on.getAttribute('data-nkv') === 'DITOLAK' && cat.length < 5) kurang = kurang || w.getAttribute('data-nk') + ' (alasan)';
          if (on) nk[w.getAttribute('data-nk')] = { status: on.getAttribute('data-nkv'), catatan: cat };
        });
        if (aksi === 'lap-setuju' && kurang) return K.toast('Putuskan nota kontan ' + kurang + ' dulu.', 'warn');
        const akhir = aksi === 'lap-setuju' && d.bisa.peranLaporan === 'KEUANGAN';
        const netto = L.netto === null ? L.dicairkan - (L.diterima === null ? L.realisasi : L.diterima) : L.netto;
        let selisih = null;
        if (akhir && netto) { selisih = await K.formSelisih(d, netto); if (!selisih) return; }
        const ok = await K.mintaPin(akhir ? 'Setujui & selesaikan' : aksi === 'lap-setuju' ? 'Setujui laporan' : 'Kembalikan laporan', 'Laporan ' + esc(L.no) + ' · realisasi ' + K.rp(L.realisasi) + '.' + (akhir ? '<br>Kasbon <b>selesai</b>' + (netto ? '; tanda terima ' + (netto > 0 ? 'pengembalian sisa ' : 'kekurangan bayar ') + '<b>' + K.rp(Math.abs(netto)) + '</b> diterbitkan.' : ' tanpa selisih.') : ''),
          pin => K.api('laporan.putuskan', { noLaporan: L.no, keputusan: aksi === 'lap-setuju' ? 'SETUJU' : 'REVISI', catatan, pin, nk, selisih: selisih || undefined }, { tulis: true, sesudah: K.sesudahUntuk(no) }));
        if (ok) {
          K.toast(akhir ? 'Laporan disetujui. Kasbon selesai.' : 'Keputusan laporan tersimpan.', 'ok');
          muatUlang(no);
          if (akhir && ok.noTandaTerima) K.tawarCetakTT(no, ok.noTandaTerima, Math.abs(ok.netto), ok.netto > 0 ? 'SISA' : 'KURANG');
        }
      } else if (aksi === 'selesaikan') {
        K.selesaikanSelisih(d);
      }
    } catch (e) { K.galat(e); }
  }

  /** Modal ambil foto (kamera/galeri) lalu PIN. */
  K.ambilFotoBukti = function (judul, keterangan) {
    let foto = null;
    return K.modal({
      judul, ikon: 'photo_camera', sub: keterangan,
      isi: '<label class="cam" for="foto-in" id="foto-zone">' + ic('add_a_photo') + 'Ambil foto bukti<span class="small muted" style="font-weight:500">Dikompres otomatis 1600 px</span></label><input id="foto-in" type="file" accept="image/*" capture="environment" hidden><div id="foto-prev"></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, { teks: 'Lanjut ke PIN', ikon: 'arrow_forward', aksi: () => { if (!foto) { K.toast('Ambil foto bukti dulu.', 'warn'); return false; } return foto; } }],
      saatBuka: el => {
        K.$('#foto-in', el).addEventListener('change', async e => {
          const f = e.target.files[0]; if (!f) return;
          try { foto = await K.kompresFoto(f); K.$('#foto-prev', el).innerHTML = '<div class="shot" style="max-width:220px"><img src="' + foto.pratinjau + '" alt=""><span class="sz">' + foto.w + '×' + foto.h + ' · ' + Math.round(foto.ukuran / 1024) + ' KB</span></div>'; }
          catch (er) { K.galat(er); }
        });
      }
    });
  };

  /** Formulir pencairan: dipakai saat Keuangan menyetujui (bolehTunda) dan saat mencairkan tahap berikutnya. */
  K.formCair = function (o) {
    let metode = K.ls.get('metodeCair', 'TUNAI') === 'TRANSFER' ? 'TRANSFER' : 'TUNAI';
    return K.modal({
      judul: o.judul, ikon: 'payments', sub: o.sub,
      isi: (o.bolehTunda ? '<label class="row nowrap small bold" style="gap:8px;margin-bottom:12px;cursor:pointer"><input type="checkbox" id="c-skr" checked style="width:18px;height:18px"> Cairkan sekarang <span class="muted" style="font-weight:500">(hapus centang bila dana dicairkan nanti)</span></label>' : '') +
        '<div id="c-isi"><div class="field"><label for="c-nom">Nominal dicairkan</label><div class="money big"><span>Rp</span><input id="c-nom" inputmode="numeric" value="' + K.rp(o.sisa, false) + '"></div><span class="hint">Maksimal ' + K.rp(o.sisa) + '. Isi lebih kecil untuk pencairan bertahap; sisanya dicairkan nanti.</span></div>' +
        '<div class="field"><label>Metode</label><div class="seg" id="c-met"><button type="button" data-m="TUNAI" class="' + (metode === 'TUNAI' ? 'on' : '') + '">' + ic('payments') + 'Tunai</button><button type="button" data-m="TRANSFER" class="' + (metode === 'TRANSFER' ? 'on' : '') + '">' + ic('account_balance') + 'Transfer</button></div></div>' +
        '<div class="grid g2"><div class="field"><label for="c-tgl">Tanggal</label><input id="c-tgl" type="date" value="' + K.hariIni() + '" max="' + K.hariIni() + '"></div><div class="field"><label for="c-cat">Catatan <span class="opt">opsional</span></label><input id="c-cat" maxlength="300" placeholder="Mis. BCA a.n. penerima"></div></div>' +
        '<div class="note">' + ic('receipt_long') + '<div><b>Tanda terima</b>Setelah disimpan, cetak tanda terima (2 lembar). Kasir dan pengaju menandatanganinya saat uang diserahkan.</div></div></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Lanjut ke PIN', ikon: 'arrow_forward', aksi: (t, el) => {
          if (o.bolehTunda && !K.$('#c-skr', el).checked) return { tunda: true };
          const nominal = K.angka(K.$('#c-nom', el).value);
          if (!(nominal > 0) || nominal > o.sisa) { K.toast('Nominal harus 1 sampai ' + K.rp(o.sisa) + '.', 'warn'); return false; }
          K.ls.set('metodeCair', metode);
          return { nominal, metode, tanggal: K.$('#c-tgl', el).value || K.hariIni(), catatan: K.$('#c-cat', el).value.trim() };
        }
      }],
      saatBuka: el => {
        K.$('#c-nom', el).addEventListener('input', e => { const v = K.angka(e.target.value); e.target.value = v ? K.rp(v, false) : ''; });
        K.on(el, 'click', '[data-m]', (e, b) => { metode = b.getAttribute('data-m'); K.$$('[data-m]', el).forEach(x => x.classList.toggle('on', x === b)); });
        const skr = K.$('#c-skr', el);
        if (skr) skr.addEventListener('change', () => { K.$('#c-isi', el).style.opacity = skr.checked ? '' : '.4'; K.$$('#c-isi input, #c-isi button', el).forEach(x => { x.disabled = !skr.checked; }); });
      }
    });
  };

  /** Formulir penyelesaian selisih (Keuangan menyetujui laporan / data lama). */
  K.formSelisih = function (d, netto) {
    let metode = 'TUNAI';
    const nm = esc(d.kasbon.nmPem || d.kasbon.pem);
    return K.modal({
      judul: netto > 0 ? 'Pengembalian sisa kasbon' : 'Pembayaran kekurangan kasbon', ikon: 'sync_alt', sub: esc(d.kasbon.no),
      isi: '<div class="mini" style="background:' + (netto > 0 ? 'var(--butter)' : 'var(--rose)') + ';margin-bottom:14px"><small>' + (netto > 0 ? nm + ' mengembalikan sisa ke Kasir' : 'Kasir membayar kekurangan kepada ' + nm) + '</small><b>' + K.rp(Math.abs(netto)) + '</b><span>' + esc(K.terbilang(Math.abs(netto))) + '</span></div>' +
        '<div class="field"><label>Metode</label><div class="seg"><button type="button" data-m="TUNAI" class="on">' + ic('payments') + 'Tunai</button><button type="button" data-m="TRANSFER">' + ic('account_balance') + 'Transfer</button></div></div>' +
        '<div class="grid g2"><div class="field"><label for="s-tgl">Tanggal</label><input id="s-tgl" type="date" value="' + K.hariIni() + '" max="' + K.hariIni() + '"></div><div class="field"><label for="s-cat">Catatan <span class="opt">opsional</span></label><input id="s-cat" maxlength="300"></div></div>' +
        '<div class="note">' + ic('receipt_long') + '<div>Tanda terima selisih akan diterbitkan untuk ditandatangani basah oleh Kasir dan pengaju.</div></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, { teks: 'Lanjut ke PIN', ikon: 'arrow_forward', aksi: (t, el) => ({ metode, tanggal: K.$('#s-tgl', el).value || K.hariIni(), catatan: K.$('#s-cat', el).value.trim() }) }],
      saatBuka: el => K.on(el, 'click', '[data-m]', (e, b) => { metode = b.getAttribute('data-m'); K.$$('[data-m]', el).forEach(x => x.classList.toggle('on', x === b)); })
    });
  };

  /** Setelah dana cair / selisih selesai: tawarkan cetak tanda terima. */
  K.tawarCetakTT = function (no, tt, nominal, jenis) {
    if (!tt) return;
    K.modal({
      judul: 'Tanda terima siap dicetak', ikon: 'receipt_long', sub: '<span class="mono">' + esc(tt) + '</span> · ' + K.rp(nominal),
      isi: '<p style="margin:0">Cetak <b>2 lembar</b> (untuk ' + (jenis === 'SISA' ? 'pengaju dan Kasir' : 'Kasir dan pengaju') + '). ' + (jenis === 'SISA' ? 'Pengaju menyerahkan sisa dana ke Kasir' : 'Kasir menyerahkan dana ke pengaju') + ', lalu keduanya menandatangani tanda terima. QR di tanda terima membuktikan nomor dan nominalnya terdaftar.</p>',
      tombol: [{ teks: 'Nanti', kelas: 'ghost', nilai: null }, { teks: 'Cetak Tanda Terima', ikon: 'print', aksi: () => { K.ke('#/cetak/tt/' + encodeURIComponent(no) + '/' + encodeURIComponent(tt)); return true; } }]
    });
  };

  /** Keuangan mencairkan tahap berikutnya (atau kasbon yang disetujui tanpa langsung dicairkan). */
  K.catatPencairan = async function (k, d) {
    const tercatat = d ? d.pencairan.filter(x => x.status !== 'BATAL').reduce((s, x) => s + x.nominal, 0) : (k.cair + (k.pend || 0));
    const sisa = k.setuju - tercatat;
    if (sisa <= 0) return K.toast('Seluruh nilai disetujui sudah dicairkan.', 'warn');
    const isi = await K.formCair({ judul: tercatat ? 'Cairkan Tahap Berikutnya' : 'Cairkan Kasbon', sub: esc(k.no) + ' · ' + esc(k.nmPem || '') + ' · sisa ' + K.rp(sisa), sisa });
    if (!isi) return;
    const ok = await K.mintaPin('Cairkan dana', 'Cairkan <b>' + K.rp(isi.nominal) + '</b> (' + (isi.metode === 'TUNAI' ? 'tunai' : 'transfer') + ') untuk ' + esc(k.no) + '.', pin => K.api('pencairan.catat', Object.assign({ no: k.no, pin }, isi), { tulis: true, sesudah: K.sesudahUntuk(k.no) }));
    if (ok) {
      K.toast('Tahap ' + ok.tahapKe + ' dicairkan ' + K.rp(ok.nominal) + '.', 'ok');
      muatUlang(k.no);
      K.tawarCetakTT(k.no, ok.noTandaTerima, ok.nominal, 'CAIR');
    }
  };

  /** (Data lama v1.0) Tahap DICATAT yang belum diserahkan Kasir: dituntaskan dengan PIN, menerbitkan tanda terima. */
  K.serahkanDana = async function (d, idCair) {
    const c = d.pencairan.find(x => x.id === idCair);
    const ok = await K.mintaPin('Tuntaskan pencairan', 'Tahap ' + c.tahapKe + ' sebesar <b>' + K.rp(c.nominal) + '</b> untuk ' + esc(d.kasbon.nmPem) + ' dicatat cair dan tanda terimanya diterbitkan.', pin => K.api('pencairan.serahkan', { id: idCair, pin }, { tulis: true, sesudah: K.sesudahUntuk(d.kasbon.no) }));
    if (ok) { K.toast('Pencairan dituntaskan. Status: ' + (K.STATUS[ok.statusKasbon] || [''])[0], 'ok'); muatUlang(d.kasbon.no); K.tawarCetakTT(d.kasbon.no, ok.noTandaTerima, c.nominal, 'CAIR'); }
  };

  /** (Data lama v1.0) Laporan menunggu Kasir: diselesaikan Keuangan/Kasir, menerbitkan tanda terima selisih. */
  K.selesaikanSelisih = async function (d) {
    const L = d.laporan;
    const isi = await K.formSelisih(d, L.netto);
    if (!isi) return;
    const ok = await K.mintaPin('Selesaikan selisih', (L.netto > 0 ? 'Pengembalian sisa ' : 'Pembayaran kekurangan ') + '<b>' + K.rp(Math.abs(L.netto)) + '</b>.', pin => K.api('laporan.selesaikan', Object.assign({ noLaporan: L.no, pin }, isi), { tulis: true, sesudah: K.sesudahUntuk(d.kasbon.no) }));
    if (ok) { K.toast('Kasbon selesai.', 'ok'); muatUlang(d.kasbon.no); K.tawarCetakTT(d.kasbon.no, ok.noTandaTerima, ok.nominal, ok.jenis === 'PENGEMBALIAN_SISA' ? 'SISA' : 'KURANG'); }
  };

  /* ======================= QR ======================= */
  K.urlVerifikasi = t => (K.CFG.GAS_URL || '') + '?v=' + t.id + '-' + t.kode;
  K.qrSvg = function (teks) {
    if (!window.qrcode) return '<div class="tiny muted">QR belum siap</div>';
    const q = window.qrcode(0, 'M'); q.addData(teks); q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR verifikasi"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#1E1B4B"/></svg>';
  };

  /* ======================= INBOX PERSETUJUAN & PENCAIRAN ======================= */
  K.rute('persetujuan', function () {
    const tind = K.tindakanSaya();
    const aju = tind.filter(t => t.jenis === 'setuju'), lap = tind.filter(t => t.jenis === 'laporan');
    const proses = K.kasbonTerlihat().filter(k => /^MENUNGGU_/.test(k.status)).sort((a, b) => (a.tgl || '').localeCompare(b.tgl || ''));
    const baris = k => '<tr class="klik" data-no="' + esc(k.no) + '"><td data-l="No."><b class="mono">' + esc(k.no) + '</b><div class="small muted">' + esc(k.pek) + '</div></td><td data-l="Pemohon">' + esc(k.nmPem) + '</td><td data-l="Diajukan">' + esc(K.tgl(k.tgl)) + '</td><td class="rp" data-l="Nilai">' + K.rp(k.setuju) + '</td><td data-l="Jalur">' + (k.jalur === 'DIREKSI' ? '<span class="chip c-telat">Direksi</span>' : '<span class="chip">Reguler</span>') + '</td><td data-l="Status">' + K.chip(k.status) + '</td></tr>';
    K.pasang({
      judul: 'Persetujuan', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Persetujuan</div><h1>Persetujuan</h1><p>Pengajuan dan laporan realisasi yang menunggu tanda tangan Anda.</p></div></div>' +
        '<div class="grid g2"><div class="card"><div class="card-h"><div><h2>Pengajuan menunggu Anda <span class="chip c-telat">' + aju.length + '</span></h2><p>Periksa, koreksi bila perlu, lalu TTD dengan PIN.</p></div></div><div class="list">' + (aju.length ? aju.map(K.kartuTindakan).join('') : K.kosong('Tidak ada pengajuan', 'Semua pengajuan sudah Anda proses.')) + '</div></div>' +
        '<div class="card"><div class="card-h"><div><h2>Laporan realisasi menunggu <span class="chip c-telat">' + lap.length + '</span></h2><p>Verifikasi nota dan nota kontan pengganti.</p></div></div><div class="list">' + (lap.length ? lap.map(K.kartuTindakan).join('') : K.kosong('Tidak ada laporan', 'Belum ada laporan yang perlu diperiksa.')) + '</div></div></div>' +
        '<div class="card"><div class="card-h"><div><h2>Semua dalam proses persetujuan</h2><p>Termasuk yang menunggu peran lain.</p></div></div>' + (proses.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>No. Kasbon</th><th>Pemohon</th><th>Diajukan</th><th class="rp">Nilai</th><th>Jalur</th><th>Status</th></tr></thead><tbody>' + proses.map(baris).join('') + '</tbody></table></div>' : K.kosong('Kosong', 'Tidak ada kasbon dalam proses.')) + '</div>',
      init: el => K.on(el, 'click', 'tr[data-no]', (e, t) => K.ke(K.urlKasbon(t.getAttribute('data-no'))))
    });
  }, { hidup: true });

  const JENIS_TT = { CAIR: ['Pencairan', 'c-penuh', 'payments'], SISA: ['Pengembalian sisa', 'c-tunggu', 'keyboard_return'], KURANG: ['Kekurangan bayar', 'c-lapor', 'add_card'] };
  let cariTT = '', semuaTT = false;
  K.rute('pencairan', function () {
    const semua = K.kasbonTerlihat();
    const keu = K.punya('KEUANGAN');
    const siapCair = semua.filter(k => ['DISETUJUI', 'CAIR_SEBAGIAN'].indexOf(k.status) > -1 && K.punya('KEUANGAN', k.pt) && k.setuju - k.cair - k.pend > 0);
    const menungguKeu = semua.filter(k => k.status === 'MENUNGGU_KEUANGAN' && K.punya('KEUANGAN', k.pt) && (k.pem !== K.s.email || K.isSuper()));
    const lama = semua.filter(k => (k.pend > 0 || (k.lap && k.lap.st === 'MENUNGGU_KASIR')) && (K.punya('KEUANGAN', k.pt) || K.punya('KASIR', k.pt)));
    const daftarTT = ((K.s.snap && K.s.snap.tt) || []).filter(x => K.ix.kasbon[x[1]] && (!K.s.pt || K.ix.kasbon[x[1]].pt === K.s.pt))
      .sort((a, b) => (b[4] || '').localeCompare(a[4] || '') || b[0].localeCompare(a[0]));
    const kartu = (k, tombol) => '<div class="entry tt-row"><span class="tile butter" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">' + ic('payments') + '</span><div class="t"><b class="mono">' + esc(k.no) + '</b><small>' + esc(k.pek) + ' · ' + esc(k.nmPem) + '</small><div class="bar" style="margin-top:6px;max-width:260px"><i style="width:' + (k.setuju ? Math.round(k.cair / k.setuju * 100) : 0) + '%"></i></div><small>Dicairkan ' + K.rp(k.cair) + ' dari ' + K.rp(k.setuju) + '</small></div>' + tombol + '</div>';
    const barisTT = x => {
      const k = K.ix.kasbon[x[1]] || {}, j = JENIS_TT[x[2]] || JENIS_TT.CAIR, batal = x[7] === 'BATAL';
      return '<div class="entry tt-row' + (batal ? ' muted' : '') + '"><span class="tile ' + (batal ? 'rose' : x[2] === 'CAIR' ? 'mint' : 'butter') + '" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">' + ic(batal ? 'close' : j[2]) + '</span><div class="t"><b class="mono">' + esc(x[0]) + '</b><small>' + esc(k.nmPem || '') + ' · ' + esc(x[1]) + '</small><small><span class="chip ' + (batal ? 'c-tolak' : j[1]) + '">' + (batal ? 'Dibatalkan' : esc(j[0]) + (x[2] === 'CAIR' ? ' tahap ' + esc(x[6]) : '')) + '</span> ' + esc(K.tgl(x[4])) + ' · ' + esc(x[5] === 'TRANSFER' ? 'Transfer' : 'Tunai') + '</small></div><b class="num" style="' + (batal ? 'text-decoration:line-through' : '') + '">' + K.rp(x[3]) + '</b><a class="btn sm ' + (batal ? 'ghost' : 'soft') + '" href="#/cetak/tt/' + encodeURIComponent(x[1]) + '/' + encodeURIComponent(x[0]) + '">' + ic('print') + 'Cetak</a></div>';
    };
    const isiTT = () => {
      const q = cariTT.trim().toLowerCase();
      const cocok = daftarTT.filter(x => !q || (x[0] + ' ' + x[1] + ' ' + ((K.ix.kasbon[x[1]] || {}).nmPem || '')).toLowerCase().indexOf(q) > -1);
      const tampil = semuaTT || q ? cocok : cocok.slice(0, 20);
      return (tampil.length ? '<div class="list">' + tampil.map(barisTT).join('') + '</div>' : K.kosong(q ? 'Tidak ditemukan' : 'Belum ada tanda terima', q ? 'Coba nomor tanda terima, nomor kasbon, atau nama pengaju.' : 'Tanda terima terbit otomatis saat Keuangan mencairkan dana atau menyelesaikan selisih.')) +
        (!semuaTT && !q && cocok.length > tampil.length ? '<button class="btn sm ghost" type="button" data-semua-tt style="margin-top:12px">Tampilkan semua (' + cocok.length + ')</button>' : '');
    };
    K.pasang({
      judul: 'Pencairan', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Pencairan</div><h1>Pencairan &amp; Tanda Terima</h1><p>' + (keu ? 'Persetujuan Keuangan langsung mencairkan dana. ' : '') + 'Cetak tanda terima, serahkan uang, lalu Kasir dan pengaju menandatanganinya.</p></div></div>' +
        (keu && menungguKeu.length ? '<div class="note warn">' + ic('approval') + '<div style="flex:1"><b>' + menungguKeu.length + ' kasbon menunggu persetujuan Keuangan</b>Persetujuan Anda sekaligus mencairkan dana dan menerbitkan tanda terima.</div><a class="btn sm" href="#/persetujuan">Buka</a></div>' : '') +
        (keu ? '<div class="card"><div class="card-h"><div><h2>Siap dicairkan <span class="chip c-tunggu">' + siapCair.length + '</span></h2><p>Sudah disetujui, masih ada sisa yang belum dicairkan (pencairan bertahap).</p></div></div><div class="list">' + (siapCair.length ? siapCair.map(k => kartu(k, '<button class="btn sm" type="button" data-cair="' + esc(k.no) + '">' + ic('payments') + 'Cairkan ' + K.rpS(k.setuju - k.cair - k.pend) + '</button>')).join('') : K.kosong('Tidak ada antrean', 'Semua kasbon yang disetujui sudah dicairkan penuh.')) + '</div></div>' : '') +
        (lama.length ? '<div class="card"><div class="card-h"><div><h2>Data lama menunggu dituntaskan <span class="chip c-tunggu">' + lama.length + '</span></h2><p>Dari alur sebelumnya (menunggu Kasir). Buka lalu tuntaskan agar tanda terimanya terbit.</p></div></div><div class="list">' + lama.map(k => kartu(k, '<a class="btn sm" href="' + K.urlKasbon(k.no) + '">' + ic('task_alt') + (k.pend > 0 ? 'Tuntaskan ' + K.rpS(k.pend) : 'Selesaikan selisih') + '</a>')).join('') + '</div></div>' : '') +
        '<div class="card"><div class="card-h"><div><h2>Tanda terima <span class="chip">' + daftarTT.length + '</span></h2><p>Cetak 2 lembar: untuk Kasir dan untuk pengaju.</p></div><div class="field" style="margin:0;min-width:220px;flex:1;max-width:340px"><input id="tt-cari" type="search" placeholder="Cari nomor / kasbon / nama" value="' + esc(cariTT) + '"></div></div><div id="tt-isi">' + isiTT() + '</div></div>',
      init: el => {
        K.on(el, 'click', '[data-cair]', (e, t) => { const k = K.ix.kasbon[t.getAttribute('data-cair')]; K.catatPencairan(k, null); });
        const segar = () => { K.$('#tt-isi', el).innerHTML = isiTT(); };
        K.$('#tt-cari', el).addEventListener('input', K.debounce(e => { cariTT = e.target.value; segar(); }, 200));
        K.on(el, 'click', '[data-semua-tt]', () => { semuaTT = true; segar(); });
      }
    });
  }, { hidup: true });
})();
