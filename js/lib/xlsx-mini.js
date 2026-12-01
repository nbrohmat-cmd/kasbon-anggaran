/* =========================================================================
   xlsx-mini.js — penulis .xlsx minimal tanpa pustaka luar (ZIP "stored" + XML SpreadsheetML).
   Mendukung: beberapa baris judul, satu baris kepala tebal berlatar kuning, angka (format #.##0),
   teks, baris total tebal, lebar kolom, bekukan baris kepala. Cukup untuk laporan kasbon.
   ========================================================================= */
(function () {
  'use strict';
  const enc = new TextEncoder();
  let TABEL_CRC = null;
  function crc32(buf) {
    if (!TABEL_CRC) {
      TABEL_CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABEL_CRC[n] = c >>> 0; }
    }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) c = TABEL_CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(berkas) { // berkas: [{nama, isi:Uint8Array}]
    const bagian = [], pusat = [];
    let offset = 0;
    const w16 = (v, a, o) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; };
    const w32 = (v, a, o) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; a[o + 2] = (v >>> 16) & 255; a[o + 3] = (v >>> 24) & 255; };
    berkas.forEach(f => {
      const nama = enc.encode(f.nama), isi = f.isi, crc = crc32(isi);
      const h = new Uint8Array(30 + nama.length);
      w32(0x04034b50, h, 0); w16(20, h, 4); w16(0x0800, h, 6); w16(0, h, 8); w16(0, h, 10); w16(0x21, h, 12);
      w32(crc, h, 14); w32(isi.length, h, 18); w32(isi.length, h, 22); w16(nama.length, h, 26); w16(0, h, 28); h.set(nama, 30);
      bagian.push(h, isi);
      const c = new Uint8Array(46 + nama.length);
      w32(0x02014b50, c, 0); w16(20, c, 4); w16(20, c, 6); w16(0x0800, c, 8); w16(0, c, 10); w16(0, c, 12); w16(0x21, c, 14);
      w32(crc, c, 16); w32(isi.length, c, 20); w32(isi.length, c, 24); w16(nama.length, c, 28); w16(0, c, 30); w16(0, c, 32); w16(0, c, 34); w16(0, c, 36); w32(0, c, 38); w32(offset, c, 42); c.set(nama, 46);
      pusat.push(c);
      offset += h.length + isi.length;
    });
    const besarPusat = pusat.reduce((s, x) => s + x.length, 0);
    const akhir = new Uint8Array(22);
    w32(0x06054b50, akhir, 0); w16(0, akhir, 4); w16(0, akhir, 6); w16(berkas.length, akhir, 8); w16(berkas.length, akhir, 10); w32(besarPusat, akhir, 12); w32(offset, akhir, 16); w16(0, akhir, 20);
    return new Blob(bagian.concat(pusat, [akhir]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const x = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const kol = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

  /**
   * Buat Blob .xlsx.
   * o: { sheet, judul:[teks...], kepala:[...], baris:[[...]], total:[...]|null, lebar:[...], angka:[idx kolom angka] }
   * Gaya: 0 biasa, 1 judul tebal besar, 2 kepala tebal kuning, 3 angka, 4 total teks, 5 total angka.
   */
  function buatXlsx(o) {
    const angka = o.angka || [];
    const rows = [];
    let r = 1;
    (o.judul || []).forEach((t, i) => { rows.push('<row r="' + r + '"><c r="A' + r + '" t="inlineStr" s="' + (i === 0 ? 1 : 0) + '"><is><t xml:space="preserve">' + x(t) + '</t></is></c></row>'); r++; });
    if ((o.judul || []).length) r++;
    const barisKepala = r;
    const sel = (v, ci, rr, gaya) => {
      const ref = kol(ci) + rr;
      if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + gaya.n + '"><v>' + v + '</v></c>';
      if (v === null || v === undefined || v === '') return '<c r="' + ref + '" s="' + gaya.t + '"/>';
      return '<c r="' + ref + '" t="inlineStr" s="' + gaya.t + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
    };
    rows.push('<row r="' + r + '">' + o.kepala.map((h, ci) => '<c r="' + kol(ci) + r + '" t="inlineStr" s="2"><is><t>' + x(h) + '</t></is></c>').join('') + '</row>'); r++;
    o.baris.forEach(b => { rows.push('<row r="' + r + '">' + b.map((v, ci) => sel(angka.indexOf(ci) > -1 && typeof v !== 'number' && v !== '' && v !== null && !isNaN(Number(v)) ? Number(v) : v, ci, r, { n: 3, t: 0 })).join('') + '</row>'); r++; });
    if (o.total) { rows.push('<row r="' + r + '">' + o.total.map((v, ci) => sel(v, ci, r, { n: 5, t: 4 })).join('') + '</row>'); r++; }
    const cols = (o.lebar || []).map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('');
    const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + barisKepala + '" topLeftCell="A' + (barisKepala + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + rows.join('') + '</sheetData>' +
      '<autoFilter ref="A' + barisKepala + ':' + kol(o.kepala.length - 1) + (barisKepala + o.baris.length) + '"/>' +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    const gaya = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>' +
      '<fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="13"/><name val="Arial"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE66D"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
      '<xf numFmtId="164" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
      '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    const nmSheet = x(String(o.sheet || 'Laporan').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
    const f = (nama, isi) => ({ nama, isi: enc.encode(isi) });
    return zip([
      f('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
      f('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
      f('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + nmSheet + '" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\'' + nmSheet + '\'!$A$' + barisKepala + ':$' + kol(o.kepala.length - 1) + '$' + (barisKepala + o.baris.length) + '</definedName></definedNames></workbook>'),
      f('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
      f('xl/worksheets/sheet1.xml', sheet),
      f('xl/styles.xml', gaya)
    ]);
  }
  window.buatXlsx = buatXlsx;
  /** Unduh .xlsx. */
  window.unduhXlsx = function (namaFile, o) {
    const blob = buatXlsx(o);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile.replace(/[\\/:*?"<>|]+/g, '-') + (/\.xlsx$/i.test(namaFile) ? '' : '.xlsx');
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
})();
