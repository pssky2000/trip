import { S, G, load, openTrip, replaceAll, addMissing, fillVouchers, fillNew, sweep } from './store.js';
import { locked, pickTrip } from './data.js';
import * as T from './time.js';
import { demo, withPast, moneySeed, seedVouchers, moreSeed } from './seed.js';
import { I, mi, $, go, sheet, closeSheet, sheetOpen, toast, pullUp } from './ui.js';
import * as plan from './v-plan.js';
import * as week from './v-week.js';
import * as sos from './v-sos.js';
import * as trips from './v-trips.js';
import * as cam from './v-cam.js';
import * as money from './v-money.js';
import * as vou from './v-voucher.js';
import * as all from './v-all.js';
import * as more from './v-more.js';
import * as spot from './v-spots.js';
import * as mail from './v-mail.js';
import * as vsync from './v-sync.js';
import * as vin from './v-in.js';
import * as inv from './v-invite.js';
import { init as syncInit, connected, who as ownWho, lost } from './sync.js';
import { isMember, isChief, viewing, setAs, setOwn, canSee } from './me.js';
const view = $('#view'), nav = $('#nav');
const TABS = [['plan', 'cal', '일정'], ['voucher', 'tic', '바우처'], ['', 'plus', '넣기'], ['money', 'won', '경비'], ['all', 'all', '전체']];
const VIEWS = { plan: plan.render, week: week.render, sos: sos.render, trips: trips.list, trip: trips.form, voucher: vou.render, money: money.render, cam: cam.render,
  all: all.render, find: all.find, pack: all.pack, ppl: all.ppl, notes: all.notes, score: more.score, pics: more.pics, tel: more.tel, talk: more.talk, ride: more.move, spot: spot.render, mail: mail.render };
const route = () => { const [k, sub] = (location.hash.slice(1) || 'plan').split('/'); return VIEWS[k] ? [k, sub] : ['plan']; };
const drawNav = tab => { const n = S.rcps.filter(r => r.st !== 'read').length; nav.classList.toggle('m3', isMember()); const ab = $('#asbar'); ab.innerHTML = all.asBar(); ab.hidden = !ab.innerHTML; nav.innerHTML = TABS.filter(t => !isMember() || ['plan', 'voucher', 'all'].includes(t[0])).map(t => t[0] ? `<a href="#${t[0]}"${t[0] === tab ? ' aria-current="page"' : ''}>${I(t[1])}${t[2]}${t[0] === 'money' && n && !locked(S.trip, T.now()) ? `<i class="bdg" aria-label="확인할 영수증 ${n}장">${n}</i>` : ''}</a>` : `<button class="add" data-a="add"><span>${I(t[1])}</span>${t[2]}</button>`).join(''); };
const SUBS = ['find', 'pack', 'ppl', 'notes', 'score', 'pics', 'tel', 'talk', 'ride', 'spot'], CHIEF = ['trips', 'trip', 'mail'], NOMEM = [...CHIEF, 'money', 'cam', 'ppl', 'notes', 'spot'];
const COLS = ['.wide>.c1', '.wide>.c2'];
function draw(keep) {
  if (!S.trip) return vin.msg(view, '볼 수 있는 여행이 없습니다', connected() ? '총무가 여행에 넣어 주면 여기에 나옵니다.' : ''); document.body.classList.remove('oncam');
  // 여러 집이 나눠 내는 여행만 회원도 정산 결과를 본다
  const [k0, s0] = route(), res = k0 === 'money' && s0 === 'settle' && S.trip.way === 'homes'; if (isMember() ? NOMEM.includes(k0) && !res : !isChief() && CHIEF.includes(k0)) return void location.replace('#plan');
  if (route()[0] === 'cam' && locked(S.trip, T.now())) return void location.replace('#money');
  const [k, sub] = route(), tab = k === 'sos' || k === 'week' ? 'plan' : k === 'mail' ? 'voucher' : isMember() && k === 'money' ? 'all' : k.startsWith('trip') || SUBS.includes(k) ? 'all' : k, y = scrollY;
  if (k !== 'cam') cam.stop(); document.body.classList.toggle('oncam', k === 'cam');
  // 펼친 화면은 왼쪽과 오른쪽이 따로 움직인다. 다시 그려도 보던 자리를 지킨다
  const at = keep ? COLS.map(q => $(q, view)?.scrollTop) : [];
  VIEWS[k](view, sub);
  COLS.forEach((q, i) => { const el = at[i] && $(q, view); if (el) el.scrollTop = at[i]; });
  drawNav(tab);
  if (keep) scrollTo(0, y);
}
const add = () => sheet(`<h3>무엇을 넣을까요?</h3><div class="big2"><button data-a="cam">${mi('rcp')}영수증 찍기</button><button data-a="sp">${mi('coin')}금액만 적기</button></div><button class="li" data-a="new">${mi('pin')}장소·일정</button>${[['tic', '예약·바우처', 'vnew'], ['pics', '사진', 'gopics'], ['memo', '불편한 점 메모', 'note']].map(x => `<button class="li" data-a="${x[2]}">${mi(x[0])}${x[1]}</button>`).join('')}`);
const acts = { ...plan.acts, ...week.acts, ...sos.acts, ...trips.acts, ...cam.acts, ...money.acts, ...vou.acts, ...more.acts, ...spot.acts, ...all.acts, ...mail.acts, ...vsync.acts, ...inv.acts, add,
  fgo: async (b, r) => { const { t, k, id } = b.dataset; try { if (t !== S.trip.id) { await openTrip(t); r(1); toast(`여행을 바꿨습니다: ${S.trip.name}`); } acts[k]({ dataset: { id } }, r); } catch (e) { console.error(e); toast('열지 못했습니다. 다시 눌러 주세요.'); } }, cam: () => go('#cam'), gopics: () => go('#pics'), close: closeSheet, fakeTel: () => toast('예시 번호라서 걸지 않습니다'),
  reset: () => sheet('<h3>처음으로 되돌릴까요?</h3><p>바꾼 일정, 적은 돈, 새로 만든 여행이 모두 지워집니다.</p><button class="btn p" style="margin-top:14px" data-a="doReset">되돌리기</button>'),
  doReset: async () => { if (connected()) return void toast('연결을 끊은 뒤에 할 수 있습니다'); setAs(''); await replaceAll(demo(T.now())); await openTrip(G.cur); go('#plan'); toast('처음 상태로 되돌렸습니다'); } };
const forms = { ...plan.forms, ...sos.forms, ...trips.forms, ...money.forms, ...vou.forms, ...more.forms, ...all.forms, ...vsync.forms };
const changes = { ...trips.changes, ...cam.changes, ...vou.changes, ...more.changes, ...all.changes }, inputs = { ...more.inputs, ...all.inputs };
cam.onChange(() => { const k = route()[0]; if (k === 'cam') cam.update(); else if (k === 'money') draw(true); else drawNav(nav.querySelector('[aria-current]')?.hash.slice(1)); });
// 지난 여행은 잠겨 있다: 바꾸는 단추를 누르면 먼저 잠금을 풀게 한다
const WRITE = new Set(['add', 'new', 'swap', 'edit', 'late', 'doLate', 'swapTo', 'near', 'nput', 'wfind', 'wput', 'del', 'did', 'undid', 'leave', 'tdel', 'tdelok', 'cam', 'sp', 'kw', 'ryes', 'ragain', 'rfix', 'rdel', 'mvdel', 'vnew', 'vhand', 'vedit', 'vdel', 'cedit', 'cdel', 'oldtel', 'packout', 'subset', 'chief', 'rolepick', 'mailgo']);
// 회원이 눌러도 되는 것만. 자기 점수와 자기 사진은 그 안에서 한 번 더 확인한다
const MEMBER = new Set(['day', 'wday', 'mode', 'spot', 'past', 'item', 'voucher', 'vday', 'vdoc', 'vgo', 'vcopy', 'who', 'when', 'tpick', 'topen', 'close', 'fakeTel', 'undo', 'sc', 'phv', 'phdel', 'tdir', 'tcat', 'tsay', 'tbig', 'onphone', 'fxsw', 'fxh', 'fwide', 'fgo', 'asout']), SUBNO = new Set(['sync', 'keepm', 'svget', 'tbl', 'tblok', 'syadd', 'synow', 'syout', 'syoutok', 'sytake', 'reset', 'doReset', 'tedit', 'tdel', 'tdelok', 'unlock', 'relock', 'subset', 'chief', 'rolepick', 'mailgo', 'mailput', 'mailno', 'mailback', 'asin', 'invite', 'invmake', 'invsend', 'kick', 'kickok', 'privok', 'privask', 'privkeep', 'saveall', 'saveok', 'reset', 'doReset', 'tlist']);
const no = a => isMember() ? !MEMBER.has(a) : !isChief() && SUBNO.has(a);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); if (no(b.dataset.a)) return void toast('총무만 할 수 있습니다'); if (WRITE.has(b.dataset.a) && locked(S.trip, T.now())) return void trips.lockSheet(); acts[b.dataset.a]?.(b, k => draw(k ?? true)); });
const sent = new WeakMap(); // [저장]을 빠르게 두 번 눌러도 한 번만 적는다
document.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); if (Date.now() - (sent.get(f) || 0) < 700) return; sent.set(f, Date.now()); if (isMember() && !['score', 'talk'].includes(f.dataset.f)) return; forms[f.dataset.f](f, k => draw(k ?? true)); });
document.addEventListener('change', e => { const c = e.target.closest('[data-c]'); if (c) changes[c.dataset.c]?.(c, k => draw(k ?? true)); });
// 금액 칸: 쉼표를 넣어 보여 준다
document.addEventListener('input', e => { if (!e.target.matches?.('[data-num]')) return; const p = e.target.value.replace(/[^\d.]/g, '').split('.'); e.target.value = p[0].replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, ',') + (p.length > 1 ? '.' + p[1].slice(0, 2) : ''); });
document.addEventListener('input', e => { const i = e.target.closest?.('[data-i]'); if (i) inputs[i.dataset.i]?.(i); });
addEventListener('hashchange', () => { if (vin.code() && !connected()) return location.reload(); draw(); scrollTo(0, 0); view.focus({ preventScroll: true }); });
// 지금 보는 메뉴를 또 누르면 맨 위로 올리고 한 번 깜빡여, 이미 그 화면인 것을 알린다
nav.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || a.hash !== location.hash) return; e.preventDefault(); draw(); scrollTo({ top: 0, behavior: 'smooth' }); view.classList.remove('again'); void view.offsetWidth; view.classList.add('again'); });
pullUp(nav, () => { if (!sheetOpen()) $('.add', nav).click(); });
matchMedia('(min-width:640px)').addEventListener('change', () => { if (S.trip) draw(true); });
// 남은 시간은 1분마다, 그리고 앱으로 돌아왔을 때 새로 센다
const tick = () => { if (document.hidden || sheetOpen() || !S.trip) return; const k = route()[0]; if (k === 'voucher' || (k === 'plan' && !plan.tick())) draw(true); };
setInterval(() => all.autobook.tick(), 10000); setInterval(tick, 60000); document.addEventListener('visibilitychange', tick);
const fake = new URLSearchParams(location.search).get('now'); if (fake) T.setNow(Date.parse(fake));
// 회원 폰: 체험판 자료를 넣지 않고 서버에서 받은 것만 본다
async function member(t) { setOwn(ownWho()); await load(); const p = pickTrip(G.trips.filter(canSee), G.cur, t); if (p) { await openTrip(p.id); await sweep(); } draw(); if (p) cam.resume(); vsync.begin(() => route()[0], draw); }
try { const t = T.now(); await syncInit(); const live = connected(); if (vin.code() && !live) await vin.render(view); else if (lost) vin.msg(view, '연결이 끊겼습니다', '다른 폰에서 새로 열었거나 총무가 연결을 끊었습니다. 계속 보려면 총무에게 새 링크를 보내 달라고 해 주세요.'); else if (vin.code()) history.replaceState(null, '', '#plan');
  if (document.querySelector('.inp')) ; else if (ownWho()) await member(t); else { if (!await load(b => withPast(b, t))) await replaceAll(demo(t)); const t1 = G.trips.find(x => x.id === 't1'); if (t1 && !live) { await addMissing('t1', () => moneySeed(t1)); await fillVouchers('t1', seedVouchers()); }
  if (!live) for (const x of G.trips) if (x.id === 't1' || x.id === 't0') await fillNew(x.id, moreSeed(x)); if (viewing() && !G.trips.some(x => x.members.some(m => m.id === viewing()))) setAs(''); await openTrip((pickTrip(G.trips.filter(x => !viewing() || x.members.some(m => m.id === viewing())), G.cur, t)).id); await sweep(); draw(); cam.resume(); mail.auto(() => route()[0] === 'voucher' && !sheetOpen() && draw(true)); vsync.begin(() => route()[0], draw); }
  navigator.storage?.persist?.().catch(() => {}); } // 폰이 자리가 모자라도 이 앱의 기록을 지우지 않게
catch (e) { console.error(e); view.innerHTML = '<h1>열지 못했습니다</h1><p class="blank">폰의 저장 공간을 쓸 수 없습니다. 비공개 창이면 일반 창에서 열어 주세요.</p>'; }
