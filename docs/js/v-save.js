// 구글 시트와 파일로 보기: 사진은 사진 파일로, 영수증과 확인서는 PDF로, 표는 엑셀로 따로 받는다
import { S, G, members, photo, pic, doc } from './store.js';
import { tables } from './table.js';
import { sellR, sellReady } from './v-money.js';
import { fakeDoc, fakePhoto } from './doc.js';
import { isChief } from './me.js';
import * as T from './time.js';
import * as M from './money.js';
import { zip, xlsx, pdf, clean } from './files.js';
import { mi, $, sheet, esc, closeSheet, sheetOpen, toast } from './ui.js';
const day = d => `${T.mnum(d)}월 ${T.dnum(d)}일`, nm = id => members().find(m => m.id === id)?.name || '', by = (a, b) => a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1, wait = ms => new Promise(r => setTimeout(r, ms));
const rcps = () => S.spends.filter(s => s.rcp).sort(by), pages = () => S.vouchers.flatMap(v => (v.files || []).flatMap(f => f.text || f.fake ? [{ v, f }] : Array.from({ length: f.pages || 0 }, (_, i) => ({ v, f, i }))));
const list = () => [
  ['xls', 'list', '엑셀 표', S.items.length + S.spends.length, S.trip.way === 'home' ? '일정과 지출을 탭으로 나눠서' : '일정, 지출, 정산을 탭으로 나눠서'],
  ['pics', 'pics', '사진', S.pics.length, `사진 파일(JPG) ${S.pics.length}장을 한 묶음으로`],
  ['rcp', 'rcp', '영수증', rcps().length, `PDF 하나에 ${rcps().length}장`],
  ['vou', 'tic', '예약 확인서', pages().length, `PDF 하나에 ${pages().length}쪽`]].filter(x => x[3]);
const row = (a, k, ic, t, u) => `<button class="ln kl" data-a="${a}"${k ? ` data-k="${k}"` : ''}><span class="kd">${mi(ic)}</span><span class="sp"><b>${t}</b><small class="num">${esc(u)}</small></span></button>`;
// 둘은 성격이 다르다: 구글 시트는 인터넷에서 여는 늘 최신 표, 파일은 받은 때 그대로 폰에 남는 것
const sec = (t, u, rows) => `<section class="today"><div class="row"><h2 class="sp">${t}</h2><small>${u}</small></div>${rows}</section>`;
const menu = () => sheet(`<h3>구글 시트와 파일로 보기</h3>${sec('인터넷에서 보기', '늘 최신 내용', row('tbl', '', 'list', '구글 시트', '앱에서 고치면 저절로 바뀝니다'))}${sec('파일로 내려받기', '받은 때 그대로', `<div id="svl">${list().map(x => row('svget', x[0], x[1], x[2], x[4])).join('')}${row('saveall', '', 'down', '모두 한 파일로', '여행 전체를 한 화면에서 쭉 보기')}</div>`)}`);

// 그림 하나를 JPG로. 이미 JPG면 그대로 쓴다(화질이 줄지 않게)
const jpg = (c, q = .88) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림')), 'image/jpeg', q));
const canvas = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); return [c, g]; };
async function bmp(b) { if (typeof b !== 'string') return createImageBitmap(b); const m = new Image(); m.src = b; await m.decode(); return m; }
async function asJpg(b) { const m = await bmp(b), w = m.width || 1200, h = m.height || 900; let o = b; if (b.type !== 'image/jpeg') { const [c, g] = canvas(w, h); g.drawImage(m, 0, 0, w, h); o = await jpg(c); } m.close?.(); return { data: new Uint8Array(await o.arrayBuffer()), w, h }; }
// 여러 개를 넷씩 받는다. 못 받은 것은 세어 두었다가 알린다
async function all(a, fn, tick) { const out = Array(a.length); let i = 0, n = 0, miss = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < a.length) { const k = i++; try { out[k] = await fn(a[k], k); } catch (e) { console.warn('담기', e.message); } if (!out[k]) miss++; tick(++n, a.length); } })); return [out.filter(Boolean), miss]; }
const lines = (g, s, w) => String(s).split('\n').flatMap(l => { const o = ['']; for (const ch of l) g.measureText(o.at(-1) + ch).width > w ? o.push(ch) : o[o.length - 1] += ch; return o; });
async function texts(t, s) { const out = [], [, g0] = canvas(10, 10); g0.font = '26px sans-serif'; const l = lines(g0, s, 1080); for (let i = 0; i < Math.max(l.length, 1); i += 40) { const [c, g] = canvas(1240, 1754); g.fillStyle = '#241b33'; g.font = '700 34px sans-serif'; g.fillText(t, 80, 110); g.font = '26px sans-serif'; l.slice(i, i + 40).forEach((x, n) => g.fillText(x, 80, 180 + n * 38)); out.push(await asJpg(await jpg(c))); } return out; }
// 영수증은 A4 한 쪽에 두 장씩, 위에 날짜와 금액을 적는다
async function rcpPage(two) {
  const [c, g] = canvas(2631, 1860), W = 877; g.scale(1.5, 1.5); two.forEach(({ s, m }, i) => { const x = i * W + 40, w = W - 80, k = Math.min(w / m.width, 1020 / m.height); g.fillStyle = '#241b33'; g.font = '700 32px sans-serif'; g.fillText(lines(g, `${day(s.date)}  ${s.title || s.cat}`, w)[0], x, 80); g.font = '28px sans-serif'; g.fillText(M.fm(s.amt, s.cur), x, 124); g.drawImage(m, x, 160, m.width * k, m.height * k); m.close?.(); }); return asJpg(await jpg(c, .9));
}
const MAKE = {
  xls: async () => { for (let i = 0; i < 50 && !sellReady(); i++) await wait(100); return [xlsx(tables(S.trip, G.people, S, `${day(T.dayOf(T.now(), 'Asia/Seoul'))}`, sellR()).filter(t => t.id !== 107).map(t => t.id === 101 ? { ...t, rows: t.rows.map(r => String(r[0] || '').startsWith('앱에서 만든 표') ? [`${day(T.dayOf(T.now(), 'Asia/Seoul'))}에 내려받은 표입니다.`] : r) } : t)), 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 0]; },
  pics: async tick => { const [a, miss] = await all([...S.pics].sort(by), async (p, i) => { const b = p.fake !== undefined ? fakePhoto(p.fake) : await photo(p.id); return b && { name: clean(`${String(i + 1).padStart(3, '0')}_${T.mnum(p.date)}월${T.dnum(p.date)}일_${nm(p.by)}`).replace(/_$/, '') + '.jpg', data: (await asJpg(b)).data, date: p.date, time: p.time }; }, tick); return [a.length && zip(a), 'zip', 'application/zip', miss]; },
  rcp: async tick => { const [a, miss] = await all(rcps(), async s => { const b = await pic(s.rcp); return b && { s, m: await bmp(b) }; }, tick), out = []; for (let i = 0; i < a.length; i += 2) out.push(await rcpPage(a.slice(i, i + 2))); return [a.length && pdf(out), 'pdf', 'application/pdf', miss]; },
  vou: async tick => { const [a, miss] = await all(pages(), async ({ v, f, i }) => { if (f.text) return texts(`${v.title} ${f.name}`, f.text); const b = f.fake ? await fakeDoc(v, f.who && nm(f.who)) : await doc(f.id, i); return b && [await asJpg(b)]; }, tick); return [a.length && pdf(a.flat()), 'pdf', 'application/pdf', miss]; }
};
export async function make(k, tick = () => {}) { const [parts, ext, type, miss] = await MAKE[k](tick); return { blob: parts && new Blob(parts, { type }), name: `${clean(S.trip.name)}_${list().find(x => x[0] === k)[2]}.${ext}`, miss }; }
export function give(blob, name) { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
let busy = false;
export const acts = {
  keepm: menu,
  svget: async b => {
    if (!isChief() || busy) return; const k = b.dataset.k, s = $('small', b), id = S.trip.id; busy = true; b.setAttribute('aria-busy', 'true'); s.textContent = '담는 중입니다';
    try {
      const x = await make(k, (n, all) => { s.textContent = `${all} 가운데 ${n} 담는 중입니다`; }); if (S.trip.id !== id) return;
      if (!x.blob) return void toast('하나도 받지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.');
      give(x.blob, x.name); toast(x.miss ? `${x.miss}장은 받지 못해 빠졌습니다. 인터넷을 확인하고 다시 받아 주세요.` : '내려받았습니다. 폰의 [내 파일] › [다운로드]에 있습니다.');
    } catch (e) { console.error(e); toast('담지 못했습니다. 다시 눌러 주세요.'); } finally { busy = false; b.removeAttribute('aria-busy'); const l = list().find(x => x[0] === k); if (l) s.textContent = l[4]; }
  }
};
