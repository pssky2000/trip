// 서버와 맞추는 규칙(화면·저장·통신과 떨어진 순수 계산)
// 기록 하나마다 이름표가 있다: 'trips/<id>', 'people/<id>', '<여행 id>/<칸>/<id>'. 밑본(base)은 마지막으로 서버와 같았던 내용 {rev, j}. j가 ''면 지워진 것
import { PER_TRIP, empty } from './data.js';
export const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x);
export const isFile = k => k.startsWith('file/');
// 읽는 중인 영수증은 그 폰의 일이라 다 읽은 뒤에 보낸다
const local = (k, x) => k === 'rcps' && x.st === 'read';
export function toRecs(trips, people, data) {
  const m = new Map(), skip = new Set(); trips.forEach(x => m.set('trips/' + x.id, canon(x))); people.forEach(x => m.set('people/' + x.id, canon(x)));
  for (const t in data) for (const k of PER_TRIP) { const v = data[t][k]; if (!v) continue; if (Array.isArray(v)) v.forEach(x => { const n = `${t}/${k}/${x.id}`; if (local(k, x)) skip.add(n); else m.set(n, canon(x)); }); else for (const i in v) m.set(`${t}/${k}/${i}`, canon(v[i])); }
  return { m, skip };
}
export function diff(base, { m, skip }) {
  const out = []; for (const [k, j] of m) { const b = base[k]; if (!b || b.j !== j) out.push({ k, rev: b?.rev || 0, j }); }
  for (const k in base) if (!isFile(k) && base[k].j && !m.has(k) && !skip.has(k)) out.push({ k, rev: base[k].rev, del: 1 }); return out;
}
// 내 것(mine), 밑본(b), 서버 것(theirs)을 하나로. 서로 다른 칸을 고쳤으면 둘 다 살리고, 같은 칸이면 내 것. 한쪽은 지우고 한쪽은 고쳤으면 고친 쪽을 살린다
export function settle(mine, b, theirs) {
  if (mine === (b || '') || mine === theirs) return theirs; if (!theirs) return mine; if (!mine) return theirs;
  const pl = x => x && typeof x === 'object' && !Array.isArray(x); if (!pl(JSON.parse(mine)) || !pl(JSON.parse(theirs))) return mine;
  const M = JSON.parse(mine), B = b ? JSON.parse(b) : {}, R = JSON.parse(theirs), o = {};
  for (const k of new Set([...Object.keys(M), ...Object.keys(R)])) { const v = canon(M[k]) !== canon(B[k]) ? M[k] : R[k]; if (v !== undefined) o[k] = v; } return canon(o);
}
// 기록이 가리키는 사진과 확인서. 여기에 없는 것은 올리지 않고, 서버에 있으면 지운다
// up: 올릴 것만. 읽는 중인 영수증은 기록이 아직 안 가서, 사진만 먼저 가면 다른 폰이 임자 없는 사진으로 알고 지운다
export function filesOf(data, up) {
  const s = new Set(); for (const t in data) { const d = data[t], a = k => d[k] || []; a('rcps').forEach(r => !(up && local('rcps', r)) && s.add(`${t}/pic/${r.id}`)); a('spends').forEach(e => e.rcp && s.add(`${t}/pic/${e.rcp}`));
    [...a('pics'), ...a('notes')].forEach(p => { s.add(`${t}/photo/${p.id}`); s.add(`${t}/thumb/${p.id}`); }); a('vouchers').forEach(v => (v.files || []).forEach(f => { for (let i = 0; i < (f.pages || 0); i++) s.add(`${t}/doc/${f.id}/${i}`); })); } return s;
}
// 회원 폰이 받은 답을 정리한다. 안 받아 준 것(no)은 밑본을 내 것과 같게 두어 서버 것이 이기게 한다
export function partial(base, push, r) {
  const nb = { ...base }, mine = k => push.find(p => p.k === k)?.j || ''; r.done.forEach(d => { nb[d.k] = { rev: d.rev, j: mine(d.k) }; }); r.no.forEach(k => { nb[k] = { rev: nb[k]?.rev || 0, j: mine(k) }; });
  if (!r.rows) return { nb, rows: [], gone: [] };
  const rows = r.rows.map(x => ({ ...x, j: isFile(x.k) ? x.j : canon(JSON.parse(x.j)) })), has = new Set(rows.map(x => x.k)), no = new Set(r.no), out = Object.keys(nb).filter(k => (nb[k].j || no.has(k)) && !has.has(k)).map(k => ({ k, rev: nb[k].rev, j: '', del: 1 }));
  return { nb, rows: [...rows, ...out], gone: out.filter(x => isFile(x.k)).map(x => x.k.slice(5)) };
}
export const tableOf = k => { const a = k.split('/'); return a[0] === 'trips' || a[0] === 'people' ? [a[0], '', a.slice(1).join('/')] : [a[0], a[1], a.slice(2).join('/')]; };
// 서버에서 온 줄들을 넣는다. get(t, 칸)으로 지금 것을 받아 바뀐 표만 [t, 칸, 새 값]으로 돌려준다. base도 고친다
export function apply(rows, base, get) {
  const T = new Map(), out = []; let changed = false;
  for (const r of rows) {
    const theirs = r.del ? '' : r.j, b = base[r.k]; base[r.k] = { rev: r.rev, j: theirs }; if (isFile(r.k)) continue;
    const [t, k, id] = tableOf(r.k); if (k && !PER_TRIP.includes(k)) continue; const n = `${t}/${k}`; if (!T.has(n)) { const v = get(t, k) ?? (k ? empty()[k] : []); T.set(n, { t, k, v: Array.isArray(v) ? [...v] : { ...v }, ch: false }); }
    const o = T.get(n), arr = Array.isArray(o.v), i = arr ? o.v.findIndex(x => x.id === id) : -1, cur = arr ? o.v[i] : o.v[id]; if (cur && local(k, cur)) continue;
    const mine = cur ? canon(cur) : '', res = settle(mine, b?.j, theirs); if (res === mine) continue; o.ch = changed = true;
    if (!res) { if (arr) o.v.splice(i, 1); else delete o.v[id]; } else if (!arr) o.v[id] = JSON.parse(res); else if (i < 0) o.v.push(JSON.parse(res)); else o.v[i] = JSON.parse(res);
  }
  T.forEach(o => { if (o.ch) out.push([o.t, o.k, o.v]); }); return { out, changed };
}
// [연결된 폰 보기]에 나올 이름. 컴퓨터가 폰 크기로 보여 줄 때도(윈도우), 폰이 컴퓨터용 화면으로 볼 때도(손가락이 닿는 리눅스) 맞게 고른다
export const device = ({ userAgent: u = '', platform: p = '', maxTouchPoints: t = 0 }) => /^Win/.test(p) ? '컴퓨터' : /iPhone|iPad/.test(u) || /^Mac/.test(p) && t > 1 ? '아이폰' : /^Mac/.test(p) ? '컴퓨터' : /Android/.test(u) || /Linux/.test(u) && t > 1 ? '안드로이드 폰' : '컴퓨터';
