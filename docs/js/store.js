// 폰 안 저장소(IndexedDB). 화면은 늘 메모리의 G·S를 보고, 바뀌면 바로 폰에 적는다. 서버와 맞추기는 sync.js.
// 모든 여행: trips, people, cur, v   여행마다: '<여행 id>/items', '/vouchers', '/contacts', '/sos', '/spends', '/moves', '/rcps', 사진은 '/pic/<영수증 id>'
import { VER, PER_TRIP, empty, migrate, memberList } from './data.js';
import { apply, tableOf } from './synccore.js';
export const G = { trips: [], people: [], cur: '' };
export const S = { trip: null, ...empty() };   // 지금 보고 있는 여행 하나. S.trip은 G.trips 안의 것과 같은 것
let dbp, undo = null, gen = 0, line = Promise.resolve();
export const hooks = { wrote() {}, fetch() {}, other() {} }; // 적은 뒤 알림, 폰에 없는 사진 받아 오기
// 읽고 나서 통째로 적는 일은 하나씩 차례로 한다(서버에서 온 것과 서로 덮어쓰지 않게)
const solo = f => { const p = line.then(f); line = p.catch(() => {}); return p; };

// 같은 폰에서 앱을 두 창으로 열었을 때: 한 창이 적으면 다른 창도 바로 다시 읽는다. 옛 내용을 든 창이 새 기록을 덮지 않게
const chan = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('trip-new'), shout = () => chan?.postMessage(1);
let rt = 0; if (chan) { chan.unref?.(); chan.onmessage = () => { clearTimeout(rt); rt = setTimeout(() => reread().catch(e => console.warn('다시 읽기', e.message)), 30); }; }
const reread = () => solo(async () => {
  const id = S.trip?.id, ks = id ? PER_TRIP.map(k => `${id}/${k}`) : []; let r, g; do { g = gen; r = await read(['trips', 'people', ...ks]); } while (g !== gen);
  G.trips = r.trips || []; G.people = r.people || []; if (id) { PER_TRIP.forEach(k => { if (r[`${id}/${k}`] !== undefined) S[k] = r[`${id}/${k}`]; }); S.trip = G.trips.find(x => x.id === id) || S.trip; } undo = null; hooks.other();
});
function db() {
  return dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('trip-new', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { dbp = null; no(r.error); };
  }));
}
async function tx(mode, fn, quiet) {
  const d = await db();
  return new Promise((ok, no) => {
    if (mode === 'readwrite') gen++; const t = d.transaction('kv', mode), out = fn(t.objectStore('kv'));
    t.oncomplete = () => { ok(out); if (mode === 'readwrite' && !quiet) { shout(); hooks.wrote(); } }; t.onerror = t.onabort = () => no(t.error);
  });
}
async function read(keys) {
  const q = await tx('readonly', s => keys.map(k => s.get(k)));
  return Object.fromEntries(keys.map((k, i) => [k, q[i].result]));
}
// 통째로 바꿔 넣기(체험판 자료, 판 옮기기). 한 번에 되거나 하나도 안 되거나
export async function replaceAll(b) {
  await tx('readwrite', s => {
    s.clear(); s.put(VER, 'v'); s.put(b.trips, 'trips'); s.put(b.people, 'people'); s.put(b.cur, 'cur');
    for (const id in b.data) PER_TRIP.forEach(k => s.put(b.data[id][k] ?? empty()[k], `${id}/${k}`));
  });
  Object.assign(G, { trips: b.trips, people: b.people, cur: b.cur }); undo = null;
}
// 여행들을 읽는다. 비어 있으면 false. 옛 틀이면 옮긴다(more: 옮길 때 더 넣을 것)
export async function load(more) {
  const r = await read(['v', 'trips', 'people', 'cur']);
  if (!r.v) {
    const old = await read(['trip', ...PER_TRIP]); if (!old.trip) return false;
    const b = migrate(old); await replaceAll(more ? more(b) : b); return true;
  }
  if (r.v > VER) throw new Error('새 판에서 만든 기록');
  Object.assign(G, { trips: r.trips || [], people: r.people || [], cur: r.cur || '' });
  return G.trips.length > 0;
}
export const openTrip = id => solo(async () => {
  const tr = G.trips.find(x => x.id === id), e = empty(), r = await read(PER_TRIP.map(k => `${id}/${k}`));
  await tx('readwrite', s => s.put(id, 'cur'), true);
  PER_TRIP.forEach(k => { S[k] = r[`${id}/${k}`] ?? e[k]; }); S.trip = tr; G.cur = id; undo = null;
});
export async function readTrip(id, k) { return (await read([`${id}/${k}`]))[`${id}/${k}`] ?? empty()[k]; }
// save('items'), save('trip'), save('people') …
export async function save(...keys) {
  await tx('readwrite', s => keys.forEach(k => PER_TRIP.includes(k) ? s.put(S[k], `${S.trip.id}/${k}`) : k === 'people' ? s.put(G.people, 'people') : s.put(G.trips, 'trips')));
}
// 여행과 사람을 함께 고친다. 실패하면 메모리도 그대로
export const saveTrip = (tr, people, data) => solo(async () => {
  const trips = G.trips.some(x => x.id === tr.id) ? G.trips.map(x => x.id === tr.id ? tr : x) : [...G.trips, tr];
  await tx('readwrite', s => { s.put(trips, 'trips'); s.put(people, 'people'); if (data) PER_TRIP.forEach(k => k in data && s.put(data[k], `${tr.id}/${k}`)); });
  G.trips = trips; G.people = people; if (S.trip?.id === tr.id) S.trip = tr;
});
export const dropTrip = id => solo(async () => {
  const trips = G.trips.filter(x => x.id !== id);
  await tx('readwrite', s => { s.put(trips, 'trips'); s.delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`)); });
  G.trips = trips; undo = null;
});
export const members = () => memberList(S.trip, G.people);
// 바꾸기: 저장에 실패하면 화면도 되돌리고 알린다. 마지막 한 번은 되돌릴 수 있다
export async function change(keys, fn) {
  const before = Object.fromEntries(keys.map(k => [k, structuredClone(S[k])])), id = S.trip.id;
  try { fn(); await save(...keys); if (S.trip.id === id) undo = before; }
  catch (e) { if (S.trip.id === id) Object.assign(S, before); throw e; }
}
export const changeItems = fn => change(['items'], fn);
export async function undoItems() {
  if (!undo) return false;
  const b = undo; undo = null; Object.assign(S, b); await save(...Object.keys(b)); return true;
}
// 영수증 사진과 '읽는 중' 표시를 한 번에 적는다
export const addRcp = (rec, blob) => solo(async () => {
  const id = S.trip.id, list = [...S.rcps, rec];
  await tx('readwrite', s => { s.put(blob, `${id}/pic/${rec.id}`); s.put(list, `${id}/rcps`); });
  S.rcps = list;
});
export async function pic(rid, tid = S.trip.id) { const k = `${tid}/pic/${rid}`; return await blob(k) ?? hooks.fetch(k); }
// 확인서 파일은 쪽마다 '<여행 id>/doc/<파일 id>/<쪽>'
export async function addDoc(id, pages) { const t = S.trip.id; await tx('readwrite', s => pages.forEach((b, i) => s.put(b, `${t}/doc/${id}/${i}`))); }
export async function doc(id, n) { const k = `${S.trip.id}/doc/${id}/${n}`; return await blob(k) ?? hooks.fetch(k); }
// 다 읽었을 때. 그사이 다른 여행을 열었어도 그 영수증의 여행에 적는다
export const patchRcp = (tid, rid, patch) => solo(async () => {
  const here = S.trip.id === tid, list = here ? S.rcps : await readTrip(tid, 'rcps'), r = list.find(x => x.id === rid); if (!r) return;
  Object.assign(r, patch); await tx('readwrite', s => s.put(list, `${tid}/rcps`));
});
// 아무 데도 쓰이지 않는 사진 지우기(앱을 켤 때 한 번)
export async function sweep() {
  const p = `${S.trip.id}/pic/`, q = await tx('readonly', s => s.getAllKeys(IDBKeyRange.bound(p, p + '\uffff'))), use = new Set([...S.rcps.map(r => r.id), ...S.spends.map(e => e.rcp)]);
  const dead = q.result.filter(k => !use.has(k.slice(p.length))); if (dead.length) await tx('readwrite', s => dead.forEach(k => s.delete(k)));
  const keep = new Set([...S.pics, ...S.notes].map(x => x.id)); for (const kind of ['photo', 'thumb']) { const pp = `${S.trip.id}/${kind}/`, pq = await tx('readonly', s => s.getAllKeys(IDBKeyRange.bound(pp, pp + '\uffff'))), old = pq.result.filter(k => !keep.has(k.slice(pp.length))); if (old.length) await tx('readwrite', s => old.forEach(k => s.delete(k))); }
  const dp = `${S.trip.id}/doc/`, dq = await tx('readonly', s => s.getAllKeys(IDBKeyRange.bound(dp, dp + '\uffff'))), has = new Set(S.vouchers.flatMap(v => (v.files || []).map(f => f.id)));
  const gone = dq.result.filter(k => !has.has(k.slice(dp.length).split('/')[0])); if (gone.length) await tx('readwrite', s => gone.forEach(k => s.delete(k)));
}
export async function addMissing(id, make) { const r = await read([`${id}/spends`]); if (r[`${id}/spends`] !== undefined) return; const d = make(); await tx('readwrite', s => Object.keys(d).forEach(k => s.put(d[k], `${id}/${k}`))); }
// 체험판: 옛 바우처에 없던 칸(확인서, 낸 돈)만 채운다. 이미 적은 것은 그대로
export async function fillVouchers(id, seeds) {
  const k = `${id}/vouchers`, a = (await read([k]))[k]; if (!a?.some(v => !v.files && seeds.some(s => s.id === v.id))) return;
  await tx('readwrite', s => s.put(a.map(v => { const d = !v.files && seeds.find(x => x.id === v.id); return d ? { ...d, ...v, rows: d.rows } : v; }), k));
}
// 여행 사진: 큰 것 '<여행 id>/photo/<id>', 목록에 쓰는 작은 것 '<여행 id>/thumb/<id>'
export async function addPhoto(id, big, small) { const t = S.trip.id; await tx('readwrite', s => { s.put(big, `${t}/photo/${id}`); if (small) s.put(small, `${t}/thumb/${id}`); }); }
export async function photo(id, small, tid = S.trip.id) { const k = `${tid}/${small ? 'thumb' : 'photo'}/${id}`; return await blob(k) ?? hooks.fetch(k); }
// 체험판: 새로 생긴 칸에만 가짜 자료를 넣는다
export async function fillNew(id, d) { const ks = Object.keys(d), r = await read(ks.map(k => `${id}/${k}`)), miss = ks.filter(k => r[`${id}/${k}`] === undefined); if (miss.length) await tx('readwrite', s => miss.forEach(k => s.put(d[k], `${id}/${k}`))); }
// ── 서버와 맞추기에 쓰는 것 ──
export async function blob(k) { return (await read([k]))[k]; }
export async function putBlob(k, b) { await tx('readwrite', s => s.put(b, k), true); }
export async function dropBlobs(ks) { await tx('readwrite', s => ks.forEach(k => s.delete(k)), true); }
const isTable = k => { const a = k.split('/'); return a.length === 2 && PER_TRIP.includes(a[1]); }, isBlob = k => /^[^/]+\/(pic|photo|thumb|doc)\//.test(k);
export async function snapshot() {
  const keys = (await tx('readonly', s => s.getAllKeys())).result, tb = keys.filter(isTable), r = await read(['trips', 'people', ...tb]), data = {};
  tb.forEach(k => { const [t, n] = k.split('/'); (data[t] ||= {})[n] = r[k]; }); return { recs: [r.trips || [], r.people || [], data], blobs: keys.filter(isBlob) };
}
// 서버에서 온 줄을 넣는다. 열려 있는 여행은 메모리의 것에 합친다(막 고쳐 아직 적는 중인 것도 살리려고). 계산과 적기는 한 번에 한다
export const merge = (rows, base) => solo(async () => {
  const other = [...new Set(rows.map(r => tableOf(r.k)).filter(([t, k]) => k && t !== S.trip?.id).map(([t, k]) => `${t}/${k}`))], d = await db(); let pre, g;
  do { g = gen; pre = await read(other); } while (g !== gen);
  const { out, changed } = apply(rows, base, (t, k) => !k ? G[t] : t === S.trip?.id ? S[k] : pre[`${t}/${k}`]); if (!changed) return false;
  gen++; await new Promise((ok, no) => {
    const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv'); t.oncomplete = () => { shout(); ok(); }; t.onerror = t.onabort = () => no(t.error);
    for (const [id, k, v] of out) { s.put(v, k ? `${id}/${k}` : id); if (!k) G[id] = v; else if (id === S.trip?.id) S[k] = v; }
  });
  S.trip = G.trips.find(x => x.id === S.trip?.id) || S.trip; undo = null; return true;
});
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
