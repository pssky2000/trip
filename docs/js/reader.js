// 영수증 읽기: 사진을 조금 줄여 서버로 보내고 받은 것을 정리한다. 돌려주는 것은 rcpread.js의 clean과 같다
import { api, connected } from './sync.js';
import { clean, race } from './rcpread.js';
const wait = ms => new Promise(r => setTimeout(r, ms));
const url = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
async function small(b) {
  if (b.size < 700000) return b; const m = await createImageBitmap(b), k = Math.min(1, 1600 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k);
  c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); const s = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)); return s && s.size < b.size ? s : b;
}
// 한꺼번에 세 장까지
let on = 0; const q = []; const turn = async f => { if (on >= 3) await new Promise(r => q.push(r)); on++; try { return await f(); } finally { on--; q.shift()?.(); } };
export async function read(blob, tr, date, sample) {
  if (sample !== undefined) { await wait(2600); const s = SAMPLES[sample]; return s.blur ? { fail: 'blur', title: s.title, place: s.place, cat: s.cat } : { total: s.total, box: s.box, title: s.title, place: s.place, cat: s.cat, sure: true }; }
  if (!connected()) return { fail: 'off' };
  return turn(async () => {
    try { const u = await url(await small(blob)), q = { a: 'read', type: u.slice(5, u.indexOf(';')), b64: u.slice(u.indexOf(',') + 1), cur: tr.cur, country: tr.country, year: tr.from.slice(0, 4) }, r = await race(from => api({ ...q, from }, 100000)); return clean(r.j, tr, date, r.sure); }
    catch (e) { console.warn('영수증 읽기', e.message, e.why || ''); return { fail: !e.code ? 'net' : ['nokey', 'busyai', 'badkey'].includes(e.code) ? e.code : e.code === 'auth' ? 'off' : 'error' }; }
  });
}
// 써 보기용 가짜 영수증
export const SAMPLES = [
  { place: '한식당 (예시)', title: '저녁', cat: '식사', rows: [['BBQ SET', 960], ['BEER', 180], ['RICE', 100]], total: 1240, box: [742, 80, 792, 920] },
  { place: '골프장 그늘집 (예시)', title: '음료', cat: '술·음료', rows: [['WATER', 90], ['COCONUT', 320]], total: 410, box: [742, 80, 792, 920] },
  { place: '야시장 (예시)', title: '수박 주스', cat: '술·음료', rows: [['WATERMELON', 150]], total: 150, blur: true }
];
export async function drawSample(n) {
  const s = SAMPLES[n], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 750; c.height = 1000;
  g.fillStyle = '#7b6f63'; g.fillRect(0, 0, 750, 1000); g.fillStyle = '#fbfaf6'; g.fillRect(45, 40, 660, 920); g.fillStyle = '#2b2926'; g.textAlign = 'center'; g.font = '700 40px sans-serif'; g.fillText(s.place, 375, 130); g.font = '26px monospace'; g.fillText('SAMPLE RECEIPT', 375, 180);
  const row = (a, b, y) => { g.textAlign = 'left'; g.fillText(a, 85, y); g.textAlign = 'right'; g.fillText(b, 665, y); };
  g.font = '32px monospace'; s.rows.forEach((r, i) => row(r[0], r[1].toFixed(2), 290 + i * 60)); g.fillText('-'.repeat(30), 665, 690);
  if (s.blur) g.filter = 'blur(9px)'; g.font = '700 44px monospace'; row('TOTAL', s.total.toLocaleString('en-US') + '.00', 782); g.filter = 'none'; g.font = '26px monospace'; g.textAlign = 'center'; g.fillText('THANK YOU', 375, 880);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
}
