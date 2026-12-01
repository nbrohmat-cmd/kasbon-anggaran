/* =========================================================================
   KASBON ANGGARAN PROYEK — admin.js
   Master Data (Proyek & RAP, Akun COA, Perusahaan, Pengguna & Akses), Pengaturan (Super Admin), Profil (No WA, sandi, PIN, keluar).
   ========================================================================= */
(function () {
  'use strict';
  const K = window.K;
  const esc = K.esc, ic = K.ic;
  const PERAN_URUT = ['PELAKSANA', 'KABAG', 'COST_CONTROL', 'DIRUT', 'KEUANGAN', 'KASIR', 'ADMIN', 'SUPER_ADMIN'];
  const PERAN_SINGKAT = { PELAKSANA: 'Pelaksana', KABAG: 'Kabag', COST_CONTROL: 'Cost Ctrl', DIRUT: 'Dirut', KEUANGAN: 'Keuangan', KASIR: 'Kasir', ADMIN: 'Admin', SUPER_ADMIN: 'Super' };

  /* ---------- data master (satu panggilan batch, disimpan sebentar di memori) ---------- */
  let master = null, masterT = 0;
  async function muatMaster(paksa) {
    if (!paksa && master && Date.now() - masterT < 60000) return master;
    const aksi = [{ action: 'proyek.list' }, { action: 'coa.list' }, { action: 'pengguna.list' }, { action: 'perusahaan.list' }];
    const h = await K.api('batch', { aksi });
    if (!h[0].ok) throw Object.assign(new Error(h[0].error.message), { code: h[0].error.code });
    master = { proyek: h[0].data, coa: h[1].ok ? h[1].data : [], pengguna: h[2].ok ? h[2].data : [], perusahaan: h[3].ok ? h[3].data : [] };
    masterT = Date.now();
    return master;
  }
  const segarkanSemua = () => { masterT = 0; K.sinkron(true); };
  const adminSemua = () => K.isSuper() || K.akses().some(a => a.peran === 'ADMIN' && a.perusahaan === 'ALL');
  const ptAdmin = () => adminSemua() ? (K.s.boot.perusahaan || []).map(p => p.kode) : K.akses().filter(a => a.peran === 'ADMIN').map(a => a.perusahaan);

  K.rute('master', function () {
    const q = K.query();
    const tab = ['proyek', 'coa', 'perusahaan', 'pengguna'].indexOf(q.tab) > -1 ? q.tab : K.ls.get('master-tab', 'proyek');
    if (!K.punya('ADMIN')) { K.pasang({ judul: 'Master Data', kembali: '#/', html: '<div class="card">' + K.kosong('Khusus Admin', 'Master data dikelola oleh Admin dan Super Admin.') + '</div>' }); return; }
    const TABS = { proyek: ['Proyek & RAP', 'engineering'], coa: ['Akun COA', 'account_tree'], perusahaan: ['Perusahaan', 'apartment'], pengguna: ['Pengguna & Akses', 'group'] };
    const kerangka = isi => '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Master Data</div><h1>Master Data</h1><p>Kelola proyek beserta RAP, akun COA, perusahaan grup, serta pengguna dan perannya.</p></div></div>' +
      '<div class="tabs">' + Object.keys(TABS).map(t => '<a href="#/master?tab=' + t + '" class="' + (t === tab ? 'on' : '') + '">' + ic(TABS[t][1]) + ' ' + TABS[t][0] + '</a>').join('') + '</div>' + isi;
    K.pasang({ judul: 'Master Data', kembali: '#/', html: kerangka('<div class="card"><div class="sk" style="height:260px"></div></div>') });
    K.ls.set('master-tab', tab);
    const masih = K.penjaga();
    muatMaster().then(m => { if (masih()) ({ proyek: tabProyek, coa: tabCoa, perusahaan: tabPerusahaan, pengguna: tabPengguna })[tab](m, kerangka); }).catch(K.galat);
  });

  /* ---------- Proyek & RAP ---------- */
  function tabProyek(m, kerangka) {
    let q = '';
    K.pasang({
      judul: 'Master Data', kembali: '#/', tetapGulir: true,
      html: kerangka('<div class="card"><div class="card-h"><div><h2>Proyek <span class="chip outline">' + m.proyek.length + '</span></h2><p>Kode proyek dipakai di nomor kasbon. RAP per akun menjadi dasar evaluasi anggaran.</p></div><button class="btn" type="button" id="pr-baru">' + ic('add') + 'Tambah Proyek</button></div>' +
        '<div class="search" style="max-width:none;margin-bottom:12px">' + ic('search') + '<input id="pr-q" placeholder="Cari kode / nama / lokasi"></div><div id="pr-isi"></div></div>'),
      init: el => {
        const gambar = () => {
          const qq = q.toLowerCase();
          const rows = m.proyek.filter(p => (!K.s.pt || p.kodePerusahaan === K.s.pt) && (!qq || (p.kodeProyek + ' ' + p.namaProyek + ' ' + (p.lokasi || '')).toLowerCase().indexOf(qq) > -1)).sort((a, b) => a.kodeProyek.localeCompare(b.kodeProyek));
          K.$('#pr-isi', el).innerHTML = rows.length ? '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Kode</th><th>Nama proyek</th><th>Perusahaan</th><th>Lokasi</th><th>Periode</th><th>Status</th><th></th></tr></thead><tbody>' +
            rows.map(p => '<tr class="klik" data-prj="' + esc(p.kodeProyek) + '"><td data-l="Kode"><b class="mono">' + esc(p.kodeProyek) + '</b></td><td data-l="Nama">' + esc(p.namaProyek) + '</td><td data-l="Perusahaan">' + esc(p.kodePerusahaan) + '</td><td data-l="Lokasi">' + esc(p.lokasi || '-') + '</td><td data-l="Periode" class="small">' + esc(p.tglMulai ? K.tgl(p.tglMulai) + ' – ' + K.tgl(p.tglSelesai) : '-') + '</td><td data-l="Status"><span class="chip ' + (p.status === 'Aktif' ? 'c-selesai' : p.status === 'Ditunda' ? 'c-tunggu' : '') + '">' + esc(p.status) + '</span></td><td><button class="btn xs soft" type="button">' + ic('edit') + 'Ubah &amp; RAP</button></td></tr>').join('') + '</tbody></table></div>'
            : K.kosong('Belum ada proyek', 'Tambahkan proyek pertama agar pelaksana bisa mengajukan kasbon proyek.');
        };
        gambar();
        K.$('#pr-q', el).addEventListener('input', K.debounce(e => { q = e.target.value; gambar(); }, 200));
        K.$('#pr-baru', el).addEventListener('click', () => formProyek(null, m));
        K.on(el, 'click', 'tr[data-prj]', (e, t) => formProyek(m.proyek.find(p => p.kodeProyek === t.getAttribute('data-prj')), m));
      }
    });
  }

  async function formProyek(p, m) {
    const pts = ptAdmin();
    const st = p ? Object.assign({}, p) : { kodeProyek: '', namaProyek: '', kodePerusahaan: K.s.pt && pts.indexOf(K.s.pt) > -1 ? K.s.pt : (pts.length === 1 ? pts[0] : ''), lokasi: '', tglMulai: '', tglSelesai: '', status: 'Aktif' };
    let rap = [], rapAwal = '';
    const akunCoa = m.coa.filter(c => c.level === 'Akun' && c.aktif);
    return K.modal({
      laci: true, judul: p ? 'Ubah Proyek ' + p.kodeProyek : 'Tambah Proyek', ikon: 'engineering',
      isi: '<div class="grid g2"><div class="field"><label for="p-kode">Kode proyek</label><input id="p-kode" maxlength="30" style="text-transform:uppercase" placeholder="Mis. PJU-SBY-26" value="' + esc(st.kodeProyek) + '"' + (p ? ' readonly' : '') + '><span class="hint">Huruf besar, angka, tanda - atau titik. Tidak bisa diubah setelah disimpan.</span></div>' +
        '<div class="field"><label for="p-pt">Perusahaan</label><select id="p-pt"><option value="">— pilih —</option>' + pts.map(k => '<option value="' + esc(k) + '"' + (k === st.kodePerusahaan ? ' selected' : '') + '>' + esc(k + ' · ' + K.namaPt(k)) + '</option>').join('') + '</select></div></div>' +
        '<div class="field"><label for="p-nama">Nama proyek / pekerjaan</label><input id="p-nama" maxlength="200" value="' + esc(st.namaProyek) + '"></div>' +
        '<div class="field"><label for="p-lok">Lokasi</label><input id="p-lok" maxlength="200" value="' + esc(st.lokasi || '') + '"></div>' +
        '<div class="grid g3"><div class="field"><label for="p-mulai">Mulai</label><input id="p-mulai" type="date" value="' + esc(st.tglMulai || '') + '"></div><div class="field"><label for="p-selesai">Selesai</label><input id="p-selesai" type="date" value="' + esc(st.tglSelesai || '') + '"></div><div class="field"><label for="p-st">Status</label><select id="p-st">' + ['Aktif', 'Selesai', 'Ditunda'].map(s => '<option' + (s === st.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div></div>' +
        '<div class="card-h" style="margin:8px 0 0"><div><h3>RAP per akun</h3><p>Rencana Anggaran Pelaksanaan. Tempel dari Excel: kolom kode akun dan nilai.</p></div><span class="chip outline" id="rap-tot"></span></div>' +
        '<div id="rap-isi"><div class="sk" style="height:120px"></div></div>' +
        '<div class="row"><button class="btn soft sm" type="button" id="rap-tambah">' + ic('add') + 'Tambah akun</button><button class="btn ghost sm" type="button" id="rap-tempel">' + ic('content_paste') + 'Tempel dari Excel</button></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Simpan Proyek & RAP', ikon: 'save', aksi: async (t, el) => {
          const d = { kodeProyek: K.$('#p-kode', el).value.trim().toUpperCase(), namaProyek: K.$('#p-nama', el).value.trim(), kodePerusahaan: K.$('#p-pt', el).value, lokasi: K.$('#p-lok', el).value.trim(), tglMulai: K.$('#p-mulai', el).value, tglSelesai: K.$('#p-selesai', el).value, status: K.$('#p-st', el).value };
          if (!d.kodeProyek || !d.namaProyek || !d.kodePerusahaan) { K.toast('Isi kode, nama, dan perusahaan proyek.', 'warn'); return false; }
          await K.api('proyek.simpan', d, { tulis: true });
          const baris = rap.filter(r => r.kodeAkun).map(r => ({ kodeAkun: r.kodeAkun, nilai: Number(r.nilai) || 0 }));
          if (JSON.stringify(baris) !== rapAwal) await K.api('rap.simpan', { kodeProyek: d.kodeProyek, baris }, { tulis: true });
          K.toast('Proyek ' + d.kodeProyek + ' tersimpan.', 'ok');
          segarkanSemua(); K.tampilkan();
          return true;
        }
      }],
      saatBuka: async el => {
        const gambarRap = () => {
          const tot = rap.reduce((s, r) => s + (Number(r.nilai) || 0), 0);
          K.$('#rap-tot', el).textContent = rap.length + ' akun · ' + K.rp(tot);
          K.$('#rap-isi', el).innerHTML = rap.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Akun</th><th class="rp" style="width:170px">Nilai RAP</th><th style="width:40px"></th></tr></thead><tbody>' +
            rap.map((r, i) => '<tr><td><span class="mono bold">' + esc(r.kodeAkun) + '</span> ' + esc(K.namaAkun(r.kodeAkun) !== r.kodeAkun ? K.namaAkun(r.kodeAkun) : ((akunCoa.find(c => c.kodeAkun === r.kodeAkun) || {}).namaAkun || '')) + '</td><td><div class="money"><span>Rp</span><input class="inp" data-rap="' + i + '" inputmode="numeric" value="' + (r.nilai ? K.rp(r.nilai, false) : '') + '"></div></td><td><button class="icon-btn" type="button" data-rap-x="' + i + '" aria-label="Hapus" style="width:32px;height:32px;color:var(--coral)">' + ic('delete') + '</button></td></tr>').join('') + '</tbody></table></div>'
            : '<p class="muted small" style="margin:0">Belum ada RAP untuk proyek ini.</p>';
        };
        if (p) {
          try { const r = await K.api('rap.ambil', { kodeProyek: p.kodeProyek }); rap = r.baris.map(b => ({ kodeAkun: b.kodeAkun, nilai: b.nilai })); } catch (e) { K.galat(e); }
        }
        rapAwal = JSON.stringify(rap.map(r => ({ kodeAkun: r.kodeAkun, nilai: Number(r.nilai) || 0 })));
        gambarRap();
        el.addEventListener('input', e => { const i = e.target.getAttribute('data-rap'); if (i === null) return; const v = K.angka(e.target.value); rap[+i].nilai = v; e.target.value = v ? K.rp(v, false) : ''; K.$('#rap-tot', el).textContent = rap.length + ' akun · ' + K.rp(rap.reduce((s, r) => s + (Number(r.nilai) || 0), 0)); });
        K.on(el, 'click', '[data-rap-x]', (e, t) => { rap.splice(+t.getAttribute('data-rap-x'), 1); gambarRap(); });
        K.$('#rap-tambah', el).addEventListener('click', async () => {
          const kd = await K.pilihAkun(K.$('#p-pt', el).value || pts[0], rap.map(r => r.kodeAkun));
          if (kd) { rap.push({ kodeAkun: kd, nilai: 0 }); rap.sort((a, b) => K.bandingKode(a.kodeAkun, b.kodeAkun)); gambarRap(); const inp = K.$('[data-rap="' + rap.findIndex(r => r.kodeAkun === kd) + '"]', el); if (inp) inp.focus(); }
        });
        K.$('#rap-tempel', el).addEventListener('click', async () => {
          const teks = await K.modal({
            judul: 'Tempel RAP dari Excel', ikon: 'content_paste', sub: 'Salin dua kolom dari Excel (kode akun, nilai) lalu tempel di sini. Baris dengan akun yang sama akan menggantikan nilai lama.',
            isi: '<textarea id="tp" rows="10" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px" placeholder="6700.120\t15000000\n5100.002\t250000000"></textarea>',
            tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, { teks: 'Pakai', aksi: (t, e2) => K.$('#tp', e2).value || null }]
          });
          if (!teks) return;
          let ok = 0; const gagal = [];
          String(teks).split(/\r?\n/).forEach(baris => {
            const sel = baris.split(/\t|;/).map(x => x.trim()).filter(Boolean);
            if (!sel.length) return;
            const kode = (sel[0].match(/\d{4}\.\d{3}(\.\d{1,3})?/) || [])[0];
            const nilai = K.angka(sel[sel.length - 1].replace(/\./g, '').replace(/,\d{1,2}$/, ''));
            if (!kode || !akunCoa.some(c => c.kodeAkun === kode)) { gagal.push(sel[0]); return; }
            const ada = rap.find(r => r.kodeAkun === kode);
            if (ada) ada.nilai = nilai; else rap.push({ kodeAkun: kode, nilai });
            ok++;
          });
          rap.sort((a, b) => K.bandingKode(a.kodeAkun, b.kodeAkun));
          gambarRap();
          K.toast(ok + ' baris RAP dibaca' + (gagal.length ? ', ' + gagal.length + ' dilewati (akun tidak dikenal: ' + gagal.slice(0, 3).join(', ') + ')' : '') + '.', gagal.length ? 'warn' : 'ok', 6000);
        });
      }
    });
  }

  /* ---------- Akun COA ---------- */
  function tabCoa(m, kerangka) {
    let q = '';
    const bisaUbah = adminSemua();
    K.pasang({
      judul: 'Master Data', kembali: '#/', tetapGulir: true,
      html: kerangka('<div class="card"><div class="card-h"><div><h2>Akun COA <span class="chip outline">' + m.coa.filter(c => c.level === 'Akun').length + ' akun</span></h2><p>Akun berlaku untuk semua perusahaan kecuali dibatasi di kolom "Aktif di".' + (bisaUbah ? '' : ' Mengubah COA butuh Admin untuk semua perusahaan.') + '</p></div>' + (bisaUbah ? '<button class="btn" type="button" id="coa-baru">' + ic('add') + 'Tambah Akun</button>' : '') + '</div>' +
        '<div class="search" style="max-width:none;margin-bottom:12px">' + ic('search') + '<input id="coa-q" placeholder="Cari kode atau nama akun"></div><div id="coa-isi"></div></div>'),
      init: el => {
        const gambar = () => {
          const qq = q.toLowerCase();
          K.$('#coa-isi', el).innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:130px">Kode</th><th>Nama akun</th><th>Aktif di</th><th>Status</th></tr></thead><tbody>' +
            m.coa.filter(c => !qq || (c.kodeAkun + ' ' + c.namaAkun).toLowerCase().indexOf(qq) > -1).map(c => '<tr class="' + (c.level === 'Judul' ? 'grp' : '') + (bisaUbah ? ' klik' : '') + '" data-kode="' + esc(c.kodeAkun) + '"><td><span class="mono' + (c.level === 'Judul' ? ' bold' : '') + '">' + esc(c.kodeAkun) + '</span></td><td>' + esc(c.namaAkun) + (c.faktural ? ' <span class="chip c-tolak">Wajib faktur</span>' : '') + '</td><td class="small">' + esc(c.aktifDi === 'ALL' ? 'Semua' : c.aktifDi) + '</td><td>' + (c.aktif ? '<span class="chip c-selesai">Aktif</span>' : '<span class="chip">Nonaktif</span>') + '</td></tr>').join('') + '</tbody></table></div>';
        };
        gambar();
        K.$('#coa-q', el).addEventListener('input', K.debounce(e => { q = e.target.value; gambar(); }, 200));
        if (bisaUbah) {
          K.$('#coa-baru', el).addEventListener('click', () => formCoa(null, m));
          K.on(el, 'click', 'tr[data-kode]', (e, t) => formCoa(m.coa.find(c => c.kodeAkun === t.getAttribute('data-kode')), m));
        }
      }
    });
  }
  function formCoa(c, m) {
    const st = c ? Object.assign({}, c) : { kodeAkun: '', namaAkun: '', level: 'Akun', faktural: false, aktifDi: 'ALL', aktif: true };
    const pilihPt = st.aktifDi === 'ALL' ? [] : st.aktifDi.split(',');
    return K.modal({
      judul: c ? 'Ubah Akun ' + c.kodeAkun : 'Tambah Akun COA', ikon: 'account_tree',
      isi: '<div class="grid g2"><div class="field"><label for="a-kode">Kode akun</label><input id="a-kode" class="mono" maxlength="20" placeholder="6700.130" value="' + esc(st.kodeAkun) + '"' + (c ? ' readonly' : '') + '><span class="hint">Format 0000.000 atau 0000.000.0</span></div>' +
        '<div class="field"><label>Level</label><div class="seg" id="a-lvl"><button type="button" data-l="Akun" class="' + (st.level === 'Akun' ? 'on' : '') + '">Akun</button><button type="button" data-l="Judul" class="' + (st.level === 'Judul' ? 'on' : '') + '">Judul kelompok</button></div></div></div>' +
        '<div class="field"><label for="a-nama">Nama akun</label><input id="a-nama" maxlength="200" value="' + esc(st.namaAkun) + '"></div>' +
        '<label class="row nowrap" style="gap:10px"><input type="checkbox" id="a-fak"' + (st.faktural ? ' checked' : '') + '> <span><b>Wajib faktur / nota asli</b><br><span class="small muted">Nota Kontan Pengganti tidak bisa dipakai di akun ini.</span></span></label>' +
        '<div class="field"><label>Aktif di perusahaan</label><div class="chips-pick" id="a-pt"><button type="button" data-pt="ALL" class="' + (!pilihPt.length ? 'on' : '') + '">Semua</button>' + (K.s.boot.perusahaan || []).map(p => '<button type="button" data-pt="' + esc(p.kode) + '" class="' + (pilihPt.indexOf(p.kode) > -1 ? 'on' : '') + '">' + esc(p.kode) + '</button>').join('') + '</div></div>' +
        '<label class="row nowrap" style="gap:10px"><input type="checkbox" id="a-aktif"' + (st.aktif ? ' checked' : '') + '> <b>Akun aktif</b></label>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Simpan', ikon: 'save', aksi: async (t, el) => {
          const pts = K.$$('#a-pt button.on', el).map(b => b.getAttribute('data-pt')).filter(x => x !== 'ALL');
          const d = { kodeAkun: K.$('#a-kode', el).value.trim(), namaAkun: K.$('#a-nama', el).value.trim(), level: K.$('#a-lvl .on', el).getAttribute('data-l'), faktural: K.$('#a-fak', el).checked, aktifDi: pts.length ? pts.join(',') : 'ALL', aktif: K.$('#a-aktif', el).checked };
          await K.api('coa.simpan', d, { tulis: true });
          K.toast('Akun ' + d.kodeAkun + ' tersimpan.', 'ok'); segarkanSemua(); K.tampilkan();
          return true;
        }
      }],
      saatBuka: el => {
        K.on(el, 'click', '#a-lvl button', (e, b) => K.$$('#a-lvl button', el).forEach(x => x.classList.toggle('on', x === b)));
        K.on(el, 'click', '#a-pt button', (e, b) => {
          if (b.getAttribute('data-pt') === 'ALL') { K.$$('#a-pt button', el).forEach(x => x.classList.toggle('on', x === b)); return; }
          b.classList.toggle('on');
          const ada = K.$$('#a-pt button.on', el).some(x => x.getAttribute('data-pt') !== 'ALL');
          K.$('#a-pt [data-pt="ALL"]', el).classList.toggle('on', !ada);
        });
      }
    });
  }

  /* ---------- Perusahaan ---------- */
  function tabPerusahaan(m, kerangka) {
    const bisaUbah = adminSemua();
    K.pasang({
      judul: 'Master Data', kembali: '#/', tetapGulir: true,
      html: kerangka('<div class="card"><div class="card-h"><div><h2>Perusahaan grup <span class="chip outline">' + m.perusahaan.length + '</span></h2><p>Kode perusahaan dipakai di nomor kasbon, folder bukti, dan saringan laporan.</p></div>' + (bisaUbah ? '<button class="btn" type="button" id="pt-baru">' + ic('add') + 'Tambah Perusahaan</button>' : '') + '</div>' +
        '<div class="grid g3">' + m.perusahaan.map(p => '<button type="button" class="card flat" data-pt="' + esc(p.kode) + '" style="text-align:left;cursor:' + (bisaUbah ? 'pointer' : 'default') + ';padding:16px"><div class="row between"><span class="code-badge">' + esc(p.kode) + '</span>' + (p.aktif ? '<span class="chip c-selesai">Aktif</span>' : '<span class="chip">Nonaktif</span>') + '</div><div class="bold" style="margin-top:8px">' + esc(p.nama) + '</div><div class="small muted">' + esc(p.alamat || 'Alamat belum diisi') + '</div></button>').join('') + '</div></div>'),
      init: el => {
        if (!bisaUbah) return;
        K.$('#pt-baru', el).addEventListener('click', () => formPerusahaan(null));
        K.on(el, 'click', '[data-pt]', (e, t) => formPerusahaan(m.perusahaan.find(p => p.kode === t.getAttribute('data-pt'))));
      }
    });
  }
  function formPerusahaan(p) {
    const st = p || { kode: '', nama: '', alamat: '', logo: '', aktif: true };
    return K.modal({
      judul: p ? 'Ubah ' + p.kode : 'Tambah Perusahaan', ikon: 'apartment',
      isi: '<div class="grid g2"><div class="field"><label for="c-kode">Kode</label><input id="c-kode" maxlength="10" style="text-transform:uppercase" value="' + esc(st.kode) + '"' + (p ? ' readonly' : '') + '></div><label class="row nowrap" style="gap:10px;align-self:end"><input type="checkbox" id="c-aktif"' + (st.aktif ? ' checked' : '') + '> <b>Aktif</b></label></div>' +
        '<div class="field"><label for="c-nama">Nama perusahaan</label><input id="c-nama" maxlength="150" placeholder="PT. ..." value="' + esc(st.nama) + '"></div>' +
        '<div class="field"><label for="c-al">Alamat (untuk kop cetak)</label><textarea id="c-al" maxlength="300">' + esc(st.alamat || '') + '</textarea></div>' +
        '<div class="field"><label for="c-logo">URL logo <span class="opt">opsional, https</span></label><input id="c-logo" maxlength="300" value="' + esc(st.logo || '') + '"></div>',
      tombol: [{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Simpan', ikon: 'save', aksi: async (t, el) => {
          const d = { kode: K.$('#c-kode', el).value.trim().toUpperCase(), nama: K.$('#c-nama', el).value.trim(), alamat: K.$('#c-al', el).value.trim(), logo: K.$('#c-logo', el).value.trim(), aktif: K.$('#c-aktif', el).checked };
          await K.api('perusahaan.simpan', d, { tulis: true });
          K.toast('Perusahaan ' + d.kode + ' tersimpan.', 'ok'); segarkanSemua(); K.tampilkan();
          return true;
        }
      }]
    });
  }

  /* ---------- Pengguna & Akses ---------- */
  function tabPengguna(m, kerangka) {
    let q = '';
    K.pasang({
      judul: 'Master Data', kembali: '#/', tetapGulir: true,
      html: kerangka('<div class="card"><div class="card-h"><div><h2>Pengguna <span class="chip outline">' + m.pengguna.length + '</span></h2><p>Satu orang bisa punya beberapa peran di beberapa perusahaan. Hanya Super Admin yang bisa memberi peran Admin atau Super Admin.</p></div><button class="btn" type="button" id="u-baru">' + ic('person_add') + 'Tambah Pengguna</button></div>' +
        '<div class="search" style="max-width:none;margin-bottom:12px">' + ic('search') + '<input id="u-q" placeholder="Cari nama, email, jabatan"></div><div id="u-isi"></div></div>'),
      init: el => {
        const gambar = () => {
          const qq = q.toLowerCase();
          const rows = m.pengguna.filter(u => !qq || (u.nama + ' ' + u.email + ' ' + (u.jabatan || '')).toLowerCase().indexOf(qq) > -1).sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
          K.$('#u-isi', el).innerHTML = '<div class="tbl-wrap"><table class="tbl resp"><thead><tr><th>Pengguna</th><th>Peran</th><th>WA</th><th>PIN</th><th>Login terakhir</th><th>Status</th></tr></thead><tbody>' +
            rows.map(u => '<tr class="klik" data-email="' + esc(u.email) + '"><td data-l="Pengguna"><div class="row nowrap"><span class="avatar" style="width:34px;height:34px;font-size:12px">' + esc(K.inisial(u.nama)) + '</span><div><b>' + esc(u.nama) + '</b><div class="tiny muted">' + esc(u.email) + (u.jabatan ? ' · ' + esc(u.jabatan) : '') + '</div></div></div></td>' +
              '<td data-l="Peran"><div class="row" style="gap:4px">' + u.akses.map(a => '<span class="chip ' + (a.peran === 'SUPER_ADMIN' || a.peran === 'ADMIN' ? 'c-telat' : 'outline') + '">' + esc(PERAN_SINGKAT[a.peran] + ' · ' + (a.perusahaan === 'ALL' ? 'Semua' : a.perusahaan)) + '</span>').join('') + '</div></td>' +
              '<td data-l="WA" class="small">' + esc(u.noWa || '-') + '</td><td data-l="PIN">' + (u.punyaPin ? '<span class="chip c-selesai">Ada</span>' : '<span class="chip c-tunggu">Belum</span>') + '</td><td data-l="Login" class="small">' + esc(u.loginTerakhir ? K.relatif(u.loginTerakhir) : 'Belum pernah') + '</td><td data-l="Status">' + (u.aktif ? '<span class="chip c-selesai">Aktif</span>' : '<span class="chip">Nonaktif</span>') + '</td></tr>').join('') + '</tbody></table></div>';
        };
        gambar();
        K.$('#u-q', el).addEventListener('input', K.debounce(e => { q = e.target.value; gambar(); }, 200));
        K.$('#u-baru', el).addEventListener('click', () => formPengguna(null));
        K.on(el, 'click', 'tr[data-email]', (e, t) => formPengguna(m.pengguna.find(u => u.email === t.getAttribute('data-email'))));
      }
    });
  }
  function formPengguna(u) {
    const sup = K.isSuper();
    const pts = (adminSemua() ? ['ALL'] : []).concat(ptAdmin());
    const akses = u ? u.akses.map(a => a.perusahaan + '|' + a.peran) : [];
    const terkunciTinggi = u && !sup && u.akses.some(a => a.peran === 'ADMIN' || a.peran === 'SUPER_ADMIN');
    const sel = (pt, peran) => {
      const on = akses.indexOf(pt + '|' + peran) > -1;
      const mati = terkunciTinggi || (!sup && (peran === 'ADMIN' || peran === 'SUPER_ADMIN')) || (peran === 'SUPER_ADMIN' && pt !== 'ALL');
      return '<td class="c"><input type="checkbox" data-ak="' + esc(pt + '|' + peran) + '"' + (on ? ' checked' : '') + (mati ? ' disabled' : '') + ' aria-label="' + esc(K.PERAN_NAMA[peran] + ' di ' + pt) + '"></td>';
    };
    return K.modal({
      laci: true, judul: u ? u.nama : 'Tambah Pengguna', ikon: u ? 'manage_accounts' : 'person_add', sub: u ? esc(u.email) : '',
      isi: (terkunciTinggi ? '<div class="note warn">' + ic('lock') + '<div>Pengguna ini Admin/Super Admin. Perannya hanya bisa diubah Super Admin.</div></div>' : '') +
        '<div class="grid g2"><div class="field"><label for="u-email">Email</label><input id="u-email" type="email" maxlength="120" value="' + esc(u ? u.email : '') + '"' + (u ? ' readonly' : '') + '></div><div class="field"><label for="u-nama">Nama lengkap</label><input id="u-nama" maxlength="120" value="' + esc(u ? u.nama : '') + '"></div></div>' +
        '<div class="grid g3"><div class="field"><label for="u-jab">Jabatan</label><input id="u-jab" maxlength="120" value="' + esc(u ? u.jabatan || '' : '') + '"></div><div class="field"><label for="u-bag">Bagian</label><input id="u-bag" maxlength="120" value="' + esc(u ? u.bagian || '' : '') + '"></div><div class="field"><label for="u-wa">No. WhatsApp</label><input id="u-wa" inputmode="tel" maxlength="20" placeholder="08…" value="' + esc(u ? u.noWa || '' : '') + '"></div></div>' +
        (u ? '' : '<div class="field"><label for="u-sandi">Kata sandi awal</label><input id="u-sandi" type="text" minlength="8" maxlength="100" value="' + esc(sandiAcak()) + '"><span class="hint">Minimal 8 karakter. Sampaikan ke pengguna, lalu minta ia menggantinya di Profil.</span></div>') +
        '<label class="row nowrap" style="gap:10px"><input type="checkbox" id="u-aktif"' + (!u || u.aktif ? ' checked' : '') + '> <b>Akun aktif</b> <span class="small muted">(nonaktif = tidak bisa masuk, sesi lama langsung keluar)</span></label>' +
        '<div class="lbl-h">' + ic('badge') + ' Peran per perusahaan</div><div class="tbl-wrap"><table class="tbl c-mini"><thead><tr><th>Perusahaan</th>' + PERAN_URUT.map(p => '<th class="c">' + esc(PERAN_SINGKAT[p]) + '</th>').join('') + '</tr></thead><tbody>' +
        pts.map(pt => '<tr><td><b>' + esc(pt === 'ALL' ? 'Semua perusahaan' : pt) + '</b></td>' + PERAN_URUT.map(p => sel(pt, p)).join('') + '</tr>').join('') + '</tbody></table></div>',
      tombol: (u ? [{ teks: 'Reset sandi', kelas: 'ghost', ikon: 'key', aksi: () => { resetSandi(u); return false; } }] : []).concat([{ teks: 'Batal', kelas: 'ghost', nilai: null }, {
        teks: 'Simpan', ikon: 'save', aksi: async (t, el) => {
          const ak = K.$$('[data-ak]:checked', el).map(x => { const [pt, peran] = x.getAttribute('data-ak').split('|'); return { perusahaan: pt, peran }; });
          if (!ak.length) { K.toast('Pilih minimal satu peran.', 'warn'); return false; }
          const d = { email: K.$('#u-email', el).value.trim().toLowerCase(), nama: K.$('#u-nama', el).value.trim(), jabatan: K.$('#u-jab', el).value.trim(), bagian: K.$('#u-bag', el).value.trim(), noWa: K.$('#u-wa', el).value.trim(), aktif: K.$('#u-aktif', el).checked };
          if (!terkunciTinggi) d.akses = ak;
          if (!u) d.sandiAwal = K.$('#u-sandi', el).value;
          await K.api('pengguna.simpan', d, { tulis: true });
          K.toast('Pengguna ' + d.nama + ' tersimpan.', 'ok');
          if (!u) K.modal({ judul: 'Akun dibuat', ikon: 'check_circle', isi: '<p style="margin:0">Sampaikan data masuk ini kepada <b>' + esc(d.nama) + '</b>:</p><div class="card flat" style="padding:14px"><div class="small muted">Email</div><b class="mono">' + esc(d.email) + '</b><div class="small muted" style="margin-top:8px">Kata sandi awal</div><b class="mono">' + esc(d.sandiAwal) + '</b></div><p class="small muted" style="margin:0">Kata sandi tidak ditampilkan lagi setelah jendela ini ditutup.</p>', tombol: [{ teks: 'Selesai', nilai: true }] });
          masterT = 0; K.tampilkan();
          return true;
        }
      }])
    });
  }
  function sandiAcak() { const h = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const a = new Uint32Array(10); crypto.getRandomValues(a); a.forEach(v => { s += h[v % h.length]; }); return s.slice(0, 4) + '-' + s.slice(4, 10); }
  async function resetSandi(u) {
    const baru = sandiAcak();
    if (!(await K.konfirmasi('Reset kata sandi?', 'Kata sandi <b>' + esc(u.nama) + '</b> diganti menjadi <b class="mono">' + esc(baru) + '</b>. PIN tanda tangannya juga perlu diatur ulang dan semua sesinya keluar.', 'Reset'))) return;
    try { await K.api('pengguna.resetSandi', { email: u.email, sandiBaru: baru }, { tulis: true }); K.modal({ judul: 'Sandi direset', ikon: 'key', isi: '<p style="margin:0">Kata sandi baru <b>' + esc(u.nama) + '</b>:</p><div class="card flat" style="padding:14px"><b class="mono" style="font-size:18px">' + esc(baru) + '</b></div>', tombol: [{ teks: 'Selesai', nilai: true }] }); masterT = 0; } catch (e) { K.galat(e); }
  }

  /* ======================= PENGATURAN (Super Admin) ======================= */
  const JENIS_ATUR = { AMBANG_DIRUT: 'rp', NK_MAKS_PER_ENTRI: 'rp', TEMPO_NONPROYEK_HARI: 'hari', PENGINGAT_SEBELUM_HARI: 'hari', PENGINGAT_SESUDAH_HARI: 'hari', NK_MAKS_PERSEN: 'persen', NOTIF_EMAIL: 'saklar', NOTIF_WA: 'saklar', FRONTEND_URL: 'url' };
  const JUDUL_ATUR = { AMBANG_DIRUT: 'Ambang persetujuan Direktur Utama', NK_MAKS_PER_ENTRI: 'Batas satu Nota Kontan', NK_MAKS_PERSEN: 'Batas total Nota Kontan per kasbon', TEMPO_NONPROYEK_HARI: 'Tempo laporan kasbon non-proyek', PENGINGAT_SEBELUM_HARI: 'Pengingat sebelum jatuh tempo', PENGINGAT_SESUDAH_HARI: 'Pengingat setelah lewat tempo', NOTIF_EMAIL: 'Notifikasi email', NOTIF_WA: 'Notifikasi WhatsApp', FRONTEND_URL: 'Alamat aplikasi (untuk tautan di notifikasi)' };
  K.rute('pengaturan', function () {
    if (!K.isSuper()) { K.pasang({ judul: 'Pengaturan', kembali: '#/', html: '<div class="card">' + K.kosong('Khusus Super Admin', 'Pengaturan aplikasi hanya bisa diubah Super Admin.') + '</div>' }); return; }
    K.pasang({ judul: 'Pengaturan', kembali: '#/', html: '<div class="card"><div class="sk" style="height:300px"></div></div>' });
    K.api('pengaturan.ambil').then(daftar => {
      const awal = {};
      daftar.forEach(d => { awal[d.kunci] = d.nilai; });
      const baris = d => {
        const j = JENIS_ATUR[d.kunci] || 'angka';
        let inp;
        if (j === 'rp') inp = '<div class="money"><span>Rp</span><input class="inp" data-k="' + d.kunci + '" data-j="rp" inputmode="numeric" value="' + K.rp(d.nilai, false) + '"></div>';
        else if (j === 'saklar') inp = '<label class="toggle"><input type="checkbox" data-k="' + d.kunci + '" data-j="saklar"' + (Number(d.nilai) === 1 ? ' checked' : '') + '><i></i></label>';
        else if (j === 'url') inp = '<input class="inp" data-k="' + d.kunci + '" data-j="url" placeholder="https://nama.github.io/kasbon/" value="' + esc(d.nilai) + '">';
        else inp = '<div class="row nowrap"><input class="inp" style="max-width:110px" data-k="' + d.kunci + '" data-j="angka" inputmode="numeric" value="' + esc(d.nilai) + '"><span class="small muted">' + (j === 'hari' ? 'hari' : j === 'persen' ? '%' : '') + '</span></div>';
        return '<div class="row between" style="padding:14px 0;border-bottom:1px solid var(--line);gap:16px"><div style="flex:1;min-width:220px"><b>' + esc(JUDUL_ATUR[d.kunci] || d.kunci) + '</b><div class="small muted">' + esc(d.keterangan || '') + '</div><div class="tiny muted mono">' + esc(d.kunci) + '</div></div><div style="min-width:200px">' + inp + '</div></div>';
      };
      K.pasang({
        judul: 'Pengaturan', kembali: '#/',
        html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Pengaturan</div><h1>Pengaturan Aplikasi</h1><p>Aturan kebijakan kasbon dan notifikasi. Perubahan berlaku untuk semua perusahaan.</p></div><button class="btn" type="button" id="at-simpan">' + ic('save') + 'Simpan Perubahan</button></div>' +
          '<div class="grid g-side"><div class="card">' + daftar.map(baris).join('') + '</div><div class="stack"><div class="card"><div class="card-h"><h3>' + ic('chat') + ' WhatsApp</h3></div><p class="small" style="margin:0">Token gateway WhatsApp (Fonnte) disimpan di <b>Script Properties</b> Apps Script, bukan di sini: isi <span class="mono">WA_PROVIDER</span> = <span class="mono">fonnte</span> dan <span class="mono">WA_TOKEN</span> = token perangkat Anda, lalu aktifkan saklar Notifikasi WhatsApp.</p></div>' +
          '<div class="card"><div class="card-h"><h3>' + ic('schedule') + ' Pengingat otomatis</h3></div><p class="small" style="margin:0">Pemicu harian pukul 07.00 WIB mengirim pengingat laporan realisasi sebelum jatuh tempo, sehari setelah lewat tempo, lalu setiap 7 hari. Antrean notifikasi diproses tiap 5 menit.</p></div></div></div>',
        init: el => {
          el.addEventListener('input', e => { if (e.target.getAttribute('data-j') === 'rp') { const v = K.angka(e.target.value); e.target.value = K.rp(v, false); } });
          K.$('#at-simpan', el).addEventListener('click', e => K.sibuk(e.currentTarget, async () => {
            const nilai = {};
            K.$$('[data-k]', el).forEach(x => {
              const k = x.getAttribute('data-k'), j = x.getAttribute('data-j');
              const v = j === 'saklar' ? (x.checked ? 1 : 0) : j === 'url' ? x.value.trim() : K.angka(x.value);
              if (String(v) !== String(awal[k])) nilai[k] = v;
            });
            if (!Object.keys(nilai).length) return K.toast('Tidak ada perubahan.', 'warn');
            try { await K.api('pengaturan.simpan', { nilai }, { tulis: true }); K.toast('Pengaturan tersimpan.', 'ok'); K.sinkron(true); K.tampilkan(); } catch (er) { K.galat(er); }
          }));
        }
      });
    }).catch(K.galat);
  });

  /* ======================= PROFIL ======================= */
  K.rute('profil', function () {
    const u = K.saya();
    const ptNama = pt => pt === 'ALL' ? 'Semua perusahaan' : K.namaPt(pt);
    K.pasang({
      judul: 'Profil', kembali: '#/',
      html: '<div class="page-h"><div><div class="crumb"><a href="#/">Dashboard</a>' + ic('chevron_right') + 'Profil</div><h1>Profil Saya</h1><p>Data akun, nomor WhatsApp untuk notifikasi, kata sandi, dan PIN tanda tangan QR.</p></div></div>' +
        '<div class="grid g-side"><div class="stack">' +
        '<div class="card"><div class="row nowrap" style="gap:16px"><span class="avatar" style="width:64px;height:64px;font-size:22px">' + esc(K.inisial(u.nama)) + '</span><div><h2 style="margin:0">' + esc(u.nama) + '</h2><div class="muted">' + esc(u.email) + '</div><div class="small">' + esc([u.jabatan, u.bagian].filter(Boolean).join(' · ')) + '</div></div></div>' +
        '<div class="lbl-h" style="margin-top:16px">' + ic('badge') + ' Peran</div><div class="row" style="gap:6px">' + (u.akses || []).map(a => '<span class="chip outline">' + esc(K.PERAN_NAMA[a.peran] + ' · ' + ptNama(a.perusahaan)) + '</span>').join('') + '</div></div>' +
        '<div class="card"><div class="card-h"><div><h3>' + ic('verified_user') + ' PIN tanda tangan QR</h3><p>6 digit untuk membubuhkan TTD QR saat mengirim atau menyetujui dokumen.</p></div>' + (u.punyaPin ? '<span class="chip c-selesai">Sudah diatur</span>' : '<span class="chip c-telat">Belum diatur</span>') + '</div>' +
        '<form id="f-pin" class="grid g3" autocomplete="off"><div class="field"><label for="pin1">PIN baru</label><input id="pin1" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="new-password"></div><div class="field"><label for="pin2">Ulangi PIN</label><input id="pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div class="field"><label for="pin-sandi">Kata sandi akun</label><input id="pin-sandi" type="password" autocomplete="current-password"></div><button class="btn" type="submit" style="grid-column:1/-1;justify-self:start">' + ic('pin') + (u.punyaPin ? 'Ganti PIN' : 'Atur PIN') + '</button></form></div>' +
        '<div class="card"><div class="card-h"><div><h3>' + ic('chat') + ' WhatsApp</h3><p>Nomor untuk notifikasi persetujuan dan pengingat laporan.</p></div></div><form id="f-wa" class="row"><input id="wa" class="inp" inputmode="tel" style="flex:1;min-width:180px" placeholder="08…" value="' + esc(u.noWa || '') + '"><button class="btn soft" type="submit">' + ic('save') + 'Simpan</button></form></div>' +
        '<div class="card"><div class="card-h"><div><h3>' + ic('key') + ' Ganti kata sandi</h3><p>Setelah mengganti kata sandi, PIN tanda tangan perlu diatur ulang.</p></div></div><form id="f-sandi" class="grid g2"><div class="field"><label for="s-lama">Kata sandi lama</label><input id="s-lama" type="password" autocomplete="current-password"></div><div class="field"><label for="s-baru">Kata sandi baru</label><input id="s-baru" type="password" minlength="8" autocomplete="new-password"><span class="hint">Minimal 8 karakter</span></div><button class="btn soft" type="submit" style="grid-column:1/-1;justify-self:start">' + ic('key') + 'Ganti Kata Sandi</button></form></div></div>' +
        '<div class="stack"><div class="card"><div class="card-h"><h3>' + ic('install_mobile') + ' Aplikasi</h3></div><p class="small muted" style="margin:0 0 12px">Versi ' + esc(K.VERSI) + ' · data terakhir disinkron ' + esc(K.s.sinkronTerakhir ? new Date(K.s.sinkronTerakhir).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-') + '</p><div class="stack" style="gap:8px">' +
        '<button class="btn soft block" type="button" id="pasang"' + (K.s.pasangPrompt ? '' : ' hidden') + '>' + ic('download') + 'Pasang di layar utama</button>' +
        '<button class="btn ghost block" type="button" id="segar">' + ic('sync') + 'Sinkronkan sekarang</button><button class="btn ghost block" type="button" id="bersih">' + ic('cleaning_services') + 'Bersihkan data tersimpan di perangkat</button></div></div>' +
        '<div class="card"><button class="btn rose block lg" type="button" id="keluar">' + ic('logout') + 'Keluar</button></div></div></div>',
      init: el => {
        const perbaruiBoot = profil => { K.s.boot.pengguna = Object.assign({}, K.s.boot.pengguna, profil); K.idb.set('kv', 'boot:' + K.s.email, K.s.boot); };
        K.$('#f-pin', el).addEventListener('submit', e => {
          e.preventDefault();
          const p1 = K.$('#pin1', el).value, p2 = K.$('#pin2', el).value, s = K.$('#pin-sandi', el).value;
          if (!/^\d{6}$/.test(p1)) return K.toast('PIN harus 6 angka.', 'warn');
          if (p1 !== p2) return K.toast('Ulangan PIN tidak sama.', 'warn');
          if (!s) return K.toast('Isi kata sandi akun untuk konfirmasi.', 'warn');
          K.sibuk(K.$('#f-pin button', el), async () => {
            try { await K.api('auth.aturPin', { pin: p1, sandi: s }, { tulis: true }); perbaruiBoot({ punyaPin: true }); K.toast('PIN tanda tangan tersimpan.', 'ok'); K.tampilkan(); } catch (er) { K.galat(er); }
          });
        });
        K.$('#f-wa', el).addEventListener('submit', e => {
          e.preventDefault();
          K.sibuk(K.$('#f-wa button', el), async () => {
            try { const r = await K.api('auth.ubahProfil', { noWa: K.$('#wa', el).value.trim() }, { tulis: true }); perbaruiBoot(r); K.$('#wa', el).value = r.noWa; K.toast('Nomor WhatsApp tersimpan.', 'ok'); } catch (er) { K.galat(er); }
          });
        });
        K.$('#f-sandi', el).addEventListener('submit', e => {
          e.preventDefault();
          const lama = K.$('#s-lama', el).value, baru = K.$('#s-baru', el).value;
          if (baru.length < 8) return K.toast('Kata sandi baru minimal 8 karakter.', 'warn');
          K.sibuk(K.$('#f-sandi button', el), async () => {
            try { const r = await K.api('auth.gantiSandi', { sandiLama: lama, sandiBaru: baru }, { tulis: true }); K.simpanSesi(r.token, K.s.email); perbaruiBoot({ punyaPin: false }); K.toast('Kata sandi diganti. Atur ulang PIN tanda tangan Anda.', 'ok', 6000); K.tampilkan(); } catch (er) { K.galat(er); }
          });
        });
        const ps = K.$('#pasang', el);
        ps.addEventListener('click', async () => { const pr = K.s.pasangPrompt; if (!pr) return; pr.prompt(); await pr.userChoice; K.s.pasangPrompt = null; ps.hidden = true; });
        K.$('#segar', el).addEventListener('click', e => K.sibuk(e.currentTarget, async () => { await K.sinkron(true); await K.kirimOutbox(); K.toast('Data terbaru sudah dimuat.', 'ok'); }));
        K.$('#bersih', el).addEventListener('click', async () => {
          if (!(await K.konfirmasi('Bersihkan data perangkat?', 'Cache foto dan data kasbon di perangkat ini dihapus lalu dimuat ulang dari server. Entri offline yang belum terkirim tetap disimpan.', 'Bersihkan'))) return;
          await K.idb.clear('img'); await K.idb.clear('kv');
          Object.keys(localStorage).filter(k => k.indexOf('kasbon:v1:') === 0 && !/:(token|email|pt)$/.test(k)).forEach(k => localStorage.removeItem(k));
          location.reload();
        });
        K.$('#keluar', el).addEventListener('click', async () => {
          if (K.outbox.jumlah && !(await K.konfirmasi('Masih ada entri offline', K.outbox.jumlah + ' catatan pengeluaran belum terkirim. Jika keluar, entri itu tetap tersimpan di perangkat ini dan terkirim saat Anda masuk lagi.', 'Tetap keluar', 'danger'))) return;
          try { await K.api('auth.logout', {}, { tulis: true, retry: 0, timeout: 8000 }); } catch (er) { /* tetap keluar lokal */ }
          await K.idb.clear('img');
          K.keluarLokal();
        });
      }
    });
  });
})();
