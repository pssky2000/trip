// 폰과 서버를 맞춘다. 폰에 먼저 적고 뒤에서 올린다. 밑본과 열쇠는 기록과 다른 칸('trip-sync')에 둔다.
// 순서가 중요하다: 기록을 먼저 적고 밑본을 나중에 적는다. 도중에 꺼져도 다음에 다시 맞추면 같아진다
import * as DB from './store.js';
import * as C from './synccore.js';
import { call } from './server.js';
let kv, cfg = null, base = {}, timer = 0, running = null, again = false, tell = () => {}, wait = 0;
export const info = { state: 'off', left: 0, at: 0, big: 0 }; // off, ok, busy, offline, busyserver, cut
export const connected = () => !!cfg;
export const api = (q, ms) => cfg ? call({ ...q, token: cfg.token }, ms) : Promise.reject(Object.assign(new Error('연결 안 됨'), { code: 'auth' }));
const box = () => kv || (kv = new Promise((ok, no) => { const r = indexedDB.open('trip-sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => { kv = null; no(r.error); }; }));
let mark = ''; // 다른 창이 밑본을 바꿨는지 알아보는 표시
async function put(o) { const d = await box(); o = { ...o, n: mark = Math.random().toString(36).slice(2) }; return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv'); for (const k in o) o[k] === null ? s.delete(k) : s.put(o[k], k); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); }); }
async function get(k) { const d = await box(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
// 영수증을 읽는 동안에는 사진 올리기를 미룬다. 앱을 내려놓으면 미루지 않는다
let holds = 0; const held = () => holds > 0 && !document.hidden;
export function hold() { holds++; let on = true; const t = setTimeout(() => free(), 40000), free = () => { if (!on) return; on = false; clearTimeout(t); if (!--holds) soon(200); }; return free; }
const set = o => { Object.assign(info, o); tell(false); };

// 회원 폰이면 그 사람 번호. 끊긴 회원 폰이면 lost
export const who = () => cfg?.who || ''; export let lost = false;
export async function init() { cfg = await get('cfg') || null; mark = await get('n'); lost = !cfg && !!await get('lost'); if (cfg) { base = await get('base') || {}; info.state = 'ok'; info.at = cfg.at || 0; } }
export function start(fn) {
  tell = fn; DB.hooks.wrote = () => cfg && soon(1500); DB.hooks.other = () => tell(true); DB.hooks.fetch = k => cfg ? down(k) : undefined;
  addEventListener('online', () => soon(0)); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(0); else if (timer) { clearTimeout(timer); timer = 0; now(); } });
  setInterval(() => !document.hidden && soon(0), 20000); soon(0);
}
export function soon(ms) { if (!cfg) return; clearTimeout(timer); timer = setTimeout(() => { timer = 0; now(); }, ms); }
export function now() {
  if (!cfg) return Promise.resolve(); if (running) { again = true; return running; }
  return running = turn().finally(() => { running = null; if (again) { again = false; soon(300); } });
}
// 앱을 두 창으로 열어도 맞추기는 한 창씩. 다른 창이 그사이 맞췄으면 그 밑본을 다시 읽고 시작한다
const turn = () => navigator.locks ? navigator.locks.request('trip-sync', { ifAvailable: true }, l => l ? fresh().then(go) : void soon(1500)) : go();
async function fresh() {
  if (await get('n') === mark) return; const had = cfg?.who; cfg = await get('cfg') || null; base = await get('base') || {}; mark = await get('n'); if (!cfg && had) location.reload();
}
async function go() {
  if (!cfg) return set({ state: 'off' });
  set({ state: 'busy' });
  try {
    await records(); const left = await files(); wait = 0; cfg.at = Date.now(); await put({ cfg }); set({ state: left ? 'busy' : 'ok', left, at: cfg.at }); if (!left && cfg.tidy !== 0) later();
  } catch (e) {
    if (e.code === 'auth' && cfg.who) { cfg = null; base = {}; await put({ cfg: null, base: null, lost: 1 }); await DB.replaceAll({ trips: [], people: [], data: {}, cur: '' }); return location.reload(); }
    if (e.code === 'auth') { cfg = null; await put({ cfg: null, base: null }); base = {}; return set({ state: 'cut' }); }
    console.warn('맞추기', e.message); set({ state: e.code ? 'busyserver' : 'offline' }); wait = Math.min(300000, (wait || 5000) * 2); soon(wait);
  }
}
// 드라이브의 여행별 폴더와 파일 이름은 조금 쉬었다가 서버가 나눈다. 안 되어도 기록에는 상관없어 다음에 다시 한다
let tt = 0, tn = 0; const later = () => { if (tt || tn > 5) return; tt = setTimeout(async () => { const c = cfg, mark = c?.tidy; try { for (let n = 0; c && c === cfg && n < 30; n++) { if (held()) break; const r = await call({ a: 'tidy', token: c.token }, 60000); if (r.left) continue; if (c.tidy === mark && !r.bad) { c.tidy = 0; await put({ cfg: c }); } else tn++; break; } } catch (e) { tn++; console.warn('폴더 나누기', e.message); } finally { tt = 0; } }, 30000); };
const dirty = () => { cfg.tidy = Date.now(); tn = 0; };
async function records() {
  if (cfg.who) return part();
  for (let n = 0; n < 60; n++) {
    const all = C.diff(base, C.toRecs(...(await DB.snapshot()).recs)), fit = all.filter(p => p.del || p.j.length <= 45000), push = []; let size = 0; info.big = all.length - fit.length;
    for (const p of fit) { size += (p.j?.length || 0) + 80; if (push.length && (size > 1.5e6 || push.length >= 400)) break; push.push(p); }
    set({ left: fit.length }); const r = await call({ a: 'sync', token: cfg.token, since: cfg.since || 0, push });
    if (push.length) dirty(); const nb = { ...base }; r.done.forEach(d => { nb[d.k] = { rev: d.rev, j: push.find(p => p.k === d.k).j || '' }; });
    const changed = r.rows.length ? await DB.merge(r.rows, nb) : false; base = nb; cfg.since = r.rev; await put({ base, cfg }); if (changed || r.rows.some(x => C.isFile(x.k))) tell(true);
    if (!r.more && fit.length <= push.length && r.done.length === push.length) return;
  }
}
// 회원 폰: 서버가 볼 것 전부를 보내 준다(달라졌을 때만). 거기에 없는 것은 지우고, 서버가 안 받는 것은 서버 것으로 되돌린다
async function part() {
  for (let n = 0; n < 20; n++) {
    const all = C.diff(base, C.toRecs(...(await DB.snapshot()).recs)), push = all.slice(0, 300); if (push.length) dirty();
    set({ left: all.length }); const r = await call({ a: 'sync', token: cfg.token, since: cfg.since || 0, h: cfg.h || '', push }), { nb, rows, gone } = C.partial(base, push, r);
    const changed = rows.length ? await DB.merge(rows, nb) : false; base = nb; cfg.since = r.rev; if (r.h) cfg.h = r.h; await put({ base, cfg }); if (gone.length) await DB.dropBlobs(gone); if (changed || gone.length || r.rows) tell(true);
    if (all.length <= push.length && r.done.length + r.no.length === push.length) return;
  }
}
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
async function files() {
  const s = await DB.snapshot(), use = C.filesOf(s.recs[2]), can = C.filesOf(s.recs[2], true), up = s.blobs.filter(k => can.has(k) && !base['file/' + k]?.j), gone = cfg.who ? [] : Object.keys(base).filter(k => C.isFile(k) && base[k].j && !use.has(k.slice(5)));
  let left = up.length; if (left) set({ left });
  // 작은 것부터 두 개씩
  up.sort((a, b) => /\/thumb\//.test(b) - /\/thumb\//.test(a)); const next = async () => { for (let k; !held() && (k = up.shift());) { const f = await DB.blob(k); if (f) { const r = await call({ a: 'put', token: cfg.token, k, type: f.type || 'image/jpeg', b64: await b64(f) }, 180000); base['file/' + k] = { rev: r.rev, j: r.j }; dirty(); await put({ base, cfg }); } set({ left: --left }); } };
  await Promise.all([next(), next()]);
  for (const k of gone) { const r = await call({ a: 'drop', token: cfg.token, k: k.slice(5) }); base[k] = { rev: r.rev, j: '' }; await put({ base }); }
  return left;
}
const coming = new Map();
function down(k) {
  if (!base['file/' + k]?.j) return; if (coming.has(k)) return coming.get(k);
  const p = (async () => { try { const r = await call({ a: 'get', token: cfg.token, k }), b = await (await fetch(`data:${r.type};base64,${r.b64}`)).blob(); await DB.putBlob(k, b); return b; } catch (e) { console.warn('사진 받기', e.message); } finally { coming.delete(k); } })(); coming.set(k, p); return p;
}
// ── 연결 ── 서버가 비어 있으면 이 폰의 것을 올리고, 이미 있으면 take()로 받아 바꾼다
let ticket = null;
export async function join(code) {
  const r = await call({ a: 'join', code, name: /Android/.test(navigator.userAgent) ? '안드로이드 폰' : /iPhone|iPad/.test(navigator.userAgent) ? '아이폰' : '컴퓨터' }); ticket = { token: r.token, since: 0 };
  if (r.rev) return 'has'; cfg = ticket; base = {}; await put({ cfg, base }); soon(0); return 'new';
}
// 회원: 받은 링크로 들어온다. 이 폰에 있던 것(체험판)은 지우고 서버 것을 받는다
export const peek = code => call({ a: 'peek', code }, 30000);
export async function accept(code, token) {
  const r = await call({ a: 'accept', code, key: token, name: /Android/.test(navigator.userAgent) ? '안드로이드 폰' : /iPhone|iPad/.test(navigator.userAgent) ? '아이폰' : '컴퓨터' });
  await DB.replaceAll({ trips: [], people: [], data: {}, cur: '' }); cfg = { token, since: 0, who: r.who }; base = {}; await put({ cfg, base, lost: null }); try { await part(); } catch (e) { console.warn('처음 받기', e.message); }
}
export async function take() {
  const nb = {}, got = { trips: [], people: [], data: {} }; let since = 0;
  for (;;) { const r = await call({ a: 'sync', token: ticket.token, since }); C.apply(r.rows, nb, (t, k) => k ? got.data[t]?.[k] : got[t]).out.forEach(([t, k, v]) => { if (k) (got.data[t] ||= {})[k] = v; else got[t] = v; }); since = r.rev; if (!r.more) break; }
  if (!got.trips.length) throw new Error('받은 여행이 없음');
  await DB.replaceAll({ ...got, cur: got.trips[0].id }); cfg = { ...ticket, since }; base = nb; await put({ cfg, base });
}
export const drop = () => { const t = ticket; ticket = null; if (t && !cfg) call({ a: 'leave', token: t.token }).catch(() => {}); };
export const code = async () => (await call({ a: 'code', token: cfg.token })).code;
export async function leave() { const t = cfg.token; clearTimeout(timer); timer = 0; if (running) await running; cfg = null; base = {}; await put({ cfg: null, base: null }); info.state = 'off'; call({ a: 'leave', token: t }).catch(() => {}); }
