// 파일 만들기: 묶음(zip), 엑셀(xlsx), PDF. 바깥 프로그램 없이 순수하게 만든다
const enc = new TextEncoder(), TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
const le = (...a) => { const v = new DataView(new ArrayBuffer(a.reduce((x, [, n]) => x + n, 0))); let p = 0; for (const [x, n] of a) { n === 4 ? v.setUint32(p, x, true) : v.setUint16(p, x, true); p += n; } return new Uint8Array(v.buffer); };
// 묶음: [{name, data: Uint8Array, date: '2026-12-15', time: '09:30'}]. 사진은 이미 줄어 있으므로 압축 없이 담는다
export function zip(list) {
  const out = [], dir = []; let at = 0, size = 0;
  for (const f of list) {
    const n = enc.encode(f.name), [y, m, d] = (f.date || '2026-01-01').split('-').map(Number), [h, mi] = (f.time || '00:00').split(':').map(Number), day = (Math.max(y, 1980) - 1980) << 9 | m << 5 | d, tm = (h || 0) << 11 | (mi || 0) << 5;
    const c = [[0x800, 2], [0, 2], [tm, 2], [day, 2], [crc32(f.data), 4], [f.data.length, 4], [f.data.length, 4], [n.length, 2], [0, 2]], a = le([0x04034b50, 4], [20, 2], ...c), b = le([0x02014b50, 4], [20, 2], [20, 2], ...c, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]);
    out.push(a, n, f.data); dir.push(b, n); at += a.length + n.length + f.data.length; size += b.length + n.length;
  }
  return [...out, ...dir, le([0x06054b50, 4], [0, 2], [0, 2], [list.length, 2], [list.length, 2], [size, 4], [at, 4], [0, 2])];
}
// 같은 이름이 둘이면 뒤에 번호. 파일 이름에 못 쓰는 글자는 뺀다
export const clean = s => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();

// 엑셀: 구글 시트에 적는 표(table.js)와 같은 규칙. 글은 글로만 넣어 식이 되지 않는다
const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', col = n => (n > 25 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26);
const num = v => typeof (v?.n ?? v) === 'number';
const cell = (v, r, c, k, right) => {
  const at = `${col(c)}${r}`, n = v && typeof v === 'object' && 'n' in v ? v.n : v, st = f => k * 5 + f;
  if (v && typeof v === 'object' && v.f) v = '있음'; else if (typeof n === 'number' && isFinite(n)) return `<c r="${at}" s="${st(v.c === 'RATE' ? 3 : typeof v !== 'object' ? 4 : v.c === 'KRW' || n % 1 === 0 ? 1 : 2)}"><v>${n}</v></c>`;
  return v ? `<c r="${at}" s="${st(right ? 4 : 0)}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>` : k ? `<c r="${at}" s="${st(0)}"/>` : '';
};
export function xlsx(tabs) {
  const page = t => { const nums = t.w.map((_, c) => !!t.head && t.rows.slice(t.head).some(r => r[0] !== '=' && num(r[c]))), rows = t.rows.map((r, i) => {
    let a = r[0] === '=' ? r.slice(1) : r; const sec = typeof a[0] === 'string' && a[0].startsWith('# '), k = i < (t.head || 0) || sec ? 1 : r[0] === '=' ? 2 : 0; if (sec) a = [a[0].slice(2), ...a.slice(1)];
    if (k) a = [...a, ...t.w.slice(a.length).map(() => '')]; return a.length ? `<row r="${i + 1}">${a.map((v, c) => cell(v, i + 1, c, k, i < t.head && nums[c])).join('')}</row>` : ''; }).join('');
    return `${H}<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${t.head ? `<pane ySplit="${t.head}" topLeftCell="A${t.head + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${t.w.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${(w / 7).toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`; };
  const xf = [0, 1, 2].flatMap(k => [0, 3, 4, 164, 0].map((f, i) => `<xf numFmtId="${f}" fontId="${k ? 1 : 0}" fillId="${k === 1 ? 2 : 0}" borderId="${k}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${i ? ' horizontal="right" indent="1"' : ' wrapText="1"'}/></xf>`)).join(''), font = b => `<font>${b ? '<b/>' : ''}<sz val="11"/><name val="맑은 고딕"/></font>`, line = (s, c) => `<border><left/><right/><top${s ? ` style="thin"><color rgb="FF58308F"/></top>` : '/>'}<bottom style="thin"><color rgb="${c}"/></bottom><diagonal/></border>`;
  const f = { '[Content_Types].xml': `<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tabs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${tabs.map((t, i) => `<sheet name="${X(t.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${NS}package/2006/relationships">${tabs.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tabs.length + 1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${NS}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00##"/></numFmts><fonts count="2">${font(0)}${font(1)}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F0F9"/></patternFill></fill></fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${line(0, 'FFE8E4EE')}${line(1, 'FF58308F')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="15">${xf}</cellXfs></styleSheet>` };
  return zip([...Object.entries(f).map(([name, s]) => ({ name, data: enc.encode(H + s) })), ...tabs.map((t, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(page(t)) }))]);
}

// PDF: 한 쪽에 JPG 하나. [{data, w, h}]. A4 세로(누운 그림은 가로)에 맞춘다
export function pdf(list) {
  const out = [], off = []; let at = 0; const put = (...a) => a.forEach(x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); at += b.length; }), obj = (n, ...a) => { off[n] = at; put(`${n} 0 obj\n`, ...a, '\nendobj\n'); };
  put('%PDF-1.4\n', new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${list.length}/Kids[${list.map((_, i) => `${i * 3 + 3} 0 R`).join(' ')}]>>`);
  list.forEach((p, i) => {
    const n = i * 3 + 3, [W, H] = p.w > p.h ? [842, 595] : [595, 842], k = Math.min(W / p.w, H / p.h), w = p.w * k, h = p.h * k, c = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((W - w) / 2).toFixed(2)} ${((H - h) / 2).toFixed(2)} cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.data.length}>>stream\n`, p.data, '\nendstream');
  });
  const x = at, n = list.length * 3 + 3; put(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return out;
}
