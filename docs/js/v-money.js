// 경비: 남은 돈 → 확인할 영수증 → 오늘 쓴 돈 → 회비·환전·정산
import { S, change, saveTrip, G, members, pic, uid } from './store.js';
import * as T from './time.js';
import * as M from './money.js';
import { status, locked } from './data.js';
import { spentOn, itemOf } from './spent.js';
import { isMember, chiefOf } from './me.js';
import { bar, lockSheet } from './v-trips.js';
import { today, resume, again } from './v-cam.js';
import { history as fxHistory, sellNow, CUT } from './fxhist.js';
import { I, mi, $, esc, sheet, closeSheet, go, toast } from './ui.js';
const cur = () => S.trip.cur, U = () => M.unit(cur()), F = n => M.fm(n, cur()), W = n => M.fm(n, 'KRW'), lock = () => locked(S.trip, T.now());
// 돌아온 뒤 남은 현지 돈은 쓸 일이 없으니 은행에 팔 때 값으로 센다. 여행 중에는 살 때 값
const left$ = () => status(S.trip, T.now()) === 'past' && way() === 'club' && !!CUT[cur()] && M.cash(S.spends, S.moves) > 0, sell = () => left$() ? sellNow(cur()) : null, calcAll = () => M.settle(S.trip, S.spends, S.moves, sell()?.r);
// 정리표를 맞추기 전에 팔 때 환율을 받아 둔다. 못 받으면 살 때 값으로 둔다
let asked = ''; export const sellR = () => sell()?.r, sellReady = () => { if (!left$() || sell()) return true; const id = S.trip.id; if (asked === id) return true; if (asked !== '…') { asked = '…'; fxHistory(cur(), Date.now()).catch(() => {}).then(() => { asked = id; }); } return false; };
// 새 환율을 받아 달라졌으면 보고 있는 화면만 다시 그린다
function fresh(again) {
  if (!left$()) return; const id = S.trip.id, h = location.hash, was = sell()?.r;
  fxHistory(cur(), Date.now()).then(() => { if (S.trip?.id === id && location.hash === h && sell()?.r !== was) again(); }).catch(() => {});
}
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
// 돈 쓰는 방식: club 회비를 걷어 함께, home 우리 집 돈으로, homes 여러 집이 나눠 내기
const way = () => S.trip.way || 'club', nameOf = id => members().find(m => m.id === id)?.name || G.people.find(p => p.id === id)?.name || '이름 없음';
const homeName = h => nameOf(h.ids[0]) + '네', homeOf = id => { const h = M.homes(S.trip).find(x => x.ids.includes(id)); return h ? homeName(h) : nameOf(id); };
const who = id => way() === 'homes' && !['pub', 'bank', 'card'].includes(id) ? homeOf(id) : id === 'card' ? '카드' : id === 'pub' ? (way() === 'home' ? '현금' : '공금') : id === 'bank' ? '회비 통장' : members().find(m => m.id === id)?.name || G.people.find(p => p.id === id)?.name || '이름 없음';
const rt = n => n < 1 ? String(+n.toPrecision(3)) : n.toFixed(2);
const day = d => `${T.mnum(d)}월 ${T.dnum(d)}일`;
const line = s => [s.place && s.place !== s.title ? s.place : '', s.payer === 'pub' ? '' : who(s.payer) + (s.payer === 'card' ? '' : way() === 'homes' && !s.gift ? '에서 냄' : s.payer === 'bank' ? '에서' : s.gift ? ' 한턱' : ' 개인 돈'), s.memo === s.title ? '' : s.memo].filter(Boolean).join(', ') || (s.cat === s.title ? '' : s.cat);
// 현지 돈으로 쓴 것은 원으로 얼마인지 작게. 카드처럼 원으로 나간 돈을 적어 두었으면 그 값, 아니면 살 때 환율
const won = s => s.cur === 'KRW' ? 0 : M.krwOf(s, M.rateOf(S.trip, S.moves)), wonOf = s => won(s) ? `<small>${W(won(s))}</small>` : '';
const row = s => `<button class="ln" data-a="spend" data-id="${s.id}"><span class="sp"><b>${esc(s.title || s.cat)}</b><small>${esc(line(s))}</small></span><span class="num rr${s.gift ? ' gf' : ''}"><b class="amt2">${al(s.amt, s.cur)}</b>${s.gift ? '<small>합계에서 뺌</small>' : wonOf(s)}</span></button>`;
// 한턱낸 돈은 함께 쓴 돈이 아니라서 합계에 넣지 않는다
const ours = l => l.filter(s => !s.gift);
const wsum = x => (l => l.every(s => s.cur === 'KRW' || won(s)) ? W(l.reduce((x, s) => x + (s.cur === 'KRW' ? s.amt : won(s)), 0)) : total(l))(ours(x)); // 날짜 합계는 원 하나로(두 줄로 밀리지 않게)
// '원'이 없는 현지 돈은 그 자리만큼 비워 숫자 끝을 원화와 맞춘다
const al = (n, c) => M.fm(n, c) + (c === 'KRW' ? '' : '<i class="wn" aria-hidden="true">\u00a0원</i>');
const total = x => { const list = ours(x), a = list.filter(s => s.cur !== 'KRW' || cur() === 'KRW').reduce((x, s) => x + s.amt, 0), w = cur() === 'KRW' ? 0 : list.filter(s => s.cur === 'KRW').reduce((x, s) => x + s.amt, 0); return a && w && M.rateOf(S.trip, S.moves) ? wsum(list) : [a || !w ? (w ? F(a) : al(a, cur())) : '', w ? W(w) : ''].filter(Boolean).join(' + '); };

// 사진은 화면을 그린 뒤에 채운다. 합계 줄 자리를 알면 그 줄만, 모르면 사진 전체
const urls = new Map();
async function fill(root) {
  for (const el of root.querySelectorAll('img[data-pic]')) {
    const id = el.dataset.pic, box = el.dataset.box ? JSON.parse(el.dataset.box) : null, key = S.trip.id + id + (el.dataset.box || '');
    try {
      if (!urls.has(key)) {
        let b = await pic(id); if (!b) { el.replaceWith(Object.assign(document.createElement('p'), { className: 'sub', textContent: '사진이 없습니다' })); continue; }
        if (box) { const m = await createImageBitmap(b), c = document.createElement('canvas'); c.width = Math.round(m.width * box.w); c.height = Math.round(m.height * box.h); c.getContext('2d').drawImage(m, m.width * box.x, m.height * box.y, c.width, c.height, 0, 0, c.width, c.height); m.close(); b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); }
        urls.set(key, URL.createObjectURL(b));
      }
      el.src = urls.get(key);
    } catch (e) { console.error(e); }
  }
}
const img = (id, box, cls) => `<button type="button" class="pic ${cls}" data-a="rview" data-id="${id}" aria-label="영수증 사진 크게 보기"><img data-pic="${id}"${box ? ` data-box="${esc(JSON.stringify(box))}"` : ''} alt="영수증 사진"></button>`;
const WHY = { blur: '금액이 흐려서 못 읽었습니다.', off: '서버에 연결하지 않은 기기라 읽지 못합니다. [전체] › [폰·컴퓨터 함께 쓰기]에서 연결해 주세요.', net: '인터넷이 없어 아직 읽지 못했습니다. 이어지면 다시 읽습니다.', nokey: '영수증 읽기 열쇠를 아직 넣지 않았습니다.', badkey: '영수증 읽기 열쇠가 맞지 않습니다. 시트에서 다시 넣어 주세요.', busyai: '지금 구글 AI가 붐빕니다. 잠시 뒤 다시 읽어 주세요.', cur: '이 여행에서 쓰는 돈이 아닌 영수증입니다.', not: '영수증이 아닌 사진 같습니다.', error: '영수증을 읽지 못했습니다.' };
const NOAGAIN = ['cur', 'not', 'off'];
function check() {
  if (lock()) return '';
  const wait = S.rcps.filter(r => r.st === 'read').length, k = S.rcps.filter(r => r.st !== 'read'), q = k[0]; let h = '';
  if (q) {
    const r = q.r || {}, ok = q.st === 'ask', c = r.cur || cur(), x = ofRcp(q), box = ok && r.sure !== false && M.cropBox(r.box), card = ok && byCard(q), dup = ok && S.spends.find(s => s.amt === r.total && s.cur === c && s.date === x.date), name = [r.place, r.title].filter(Boolean).join(' ') || `${day(q.date)} ${q.time}에 찍은 영수증`;
    h += `<section class="chk"><div class="row"><b class="sp">${esc(name)}</b>${k.length > 1 ? `<span class="sub sm">확인할 것 ${k.length}장</span>` : ''}</div>${ok ? `<p class="sub">${day(x.date)}${x.time ? ' ' + esc(x.time) : ''}</p>` : `<p>${WHY[r.fail] || WHY.error}</p>`}${img(q.id, box, box ? 'crop' : 'whole')}${ok ? `<p class="ask1 num">${M.fm(r.total, c)} 맞나요?</p>${r.off ? `<p class="warn">영수증 날짜는 ${day(r.off)}인데 여행 기간이 아니라 ${day(x.date)}로 적습니다.</p>` : ''}${r.sure === false ? '<p class="warn">글씨가 또렷하지 않습니다. 사진의 합계와 꼭 맞춰 보세요.</p>' : ''}${card ? '<p class="warn">카드로 낸 영수증입니다. 누구 카드인지 골라 주세요.</p>' : ''}${dup ? `<p class="warn">같은 날 같은 금액이 이미 있습니다: ${esc(dup.title || dup.cat)}</p>` : ''}<div class="btns">${card ? `<button class="btn p" data-a="rfix" data-id="${q.id}">낸 돈 고르기</button><button class="btn" data-a="ryes" data-id="${q.id}">공금으로 냄</button></div>` : `<button class="btn p" data-a="ryes" data-id="${q.id}">맞음</button><button class="btn" data-a="rfix" data-id="${q.id}">고치기</button></div>`}<p class="tip"${card ? ' hidden' : ''}>[맞음]을 누르면 ${x.payer === 'bank' ? '회비 통장에서' : x.payer === 'card' ? '카드로' : { club: '공금에서', home: '현금으로', homes: esc(who(x.payer)) + '에서' }[way()]} 낸 것으로 적습니다.</p>` : `<button class="btn p" style="margin-top:12px" data-a="rfix" data-id="${q.id}">사진 보고 금액 적기</button>${r.fail === 'not' ? `<button class="btn r" data-a="rdel" data-id="${q.id}">이 사진 지우기</button>` : ''}${NOAGAIN.includes(r.fail) ? '' : `<button class="btn" data-a="ragain" data-id="${q.id}">다시 읽기</button>`}`}</section>`;
  }
  if (wait) h += `<div class="wait" role="status"><span class="spin"></span><div><b>영수증 ${wait}장 읽는 중</b><small>다른 일을 하셔도 됩니다</small></div></div>`;
  return h;
}
export function render(v, sub) {
  if (sub === 'all') return all(v); if (sub === 'settle') return table(v);
  resume(); fresh(() => render(v, sub));
  const now = status(S.trip, T.now()) === 'now', list = now ? S.spends.filter(s => s.date === today()) : S.spends, top = M.byDate(list).flatMap(x => x[1]).slice(0, 3), c = M.cash(S.spends, S.moves), w = way(), st = calcAll(), ex = S.moves.some(m => m.kind === 'ex');
  const head = w === 'club' ? `<section class="today now1">${band('남은 돈', cur() === 'KRW' || st.rate || !c ? W(st.left) : `${F(c)} + ${W(M.bank(S.spends, S.moves))}`)}${rest(st.sell || st.rate)}</section>${c < 0 ? '<p class="warn">받은 돈보다 쓴 돈이 많습니다. 환전을 빠뜨렸는지 봐 주세요.</p>' : ''}` : `<section class="today now1">${band(now ? '지금까지 쓴 돈' : '모두 쓴 돈', st.noRate ? total(S.spends) : W(st.total))}${w === 'home' && ex ? `<dl class="rest"><dt>남은 현금</dt><dd class="num">${F(c)}</dd></dl>` : ''}</section>${st.noRate ? '<p class="sub">환율을 적으면 원으로 더해 보여 줍니다.</p>' : ''}`;
  // 다녀온 여행은 마지막 세 줄 대신 여행 중·여행 전 두 줄. 누르면 그 탭이 열린다
  const [A, B] = halves(), sl = (v, t, u, l) => `<button class="ln" data-a="sgo" data-v="${v}"><span class="sp"><b class="go1">${t}${I('r')}</b><small class="num">${u}</small></span><b class="num amt2 big1">${wsum(l)}</b></button>`;
  const split = status(S.trip, T.now()) === 'past' && A.length && B.length ? sl('', '여행 중에 쓴 돈', `${day(S.trip.from)}~${S.trip.from.slice(0, 7) === S.trip.to.slice(0, 7) ? T.dnum(S.trip.to) + '일' : day(S.trip.to)}`, A) + sl('1', '여행 전 예약', '떠나기 전에 낸 돈', B) : '';
  const exb = `<button class="btn" data-a="ex">${cur() === 'KRW' ? '현금 찾기' : '환전'}</button>`, btns = w === 'club' ? `<button class="btn" data-a="fee">회비</button>${exb}<button class="btn" data-a="settle">정산</button>` : w === 'home' ? `${exb}<button class="btn" data-a="settle">어디에 썼나</button>` : `${cur() === 'KRW' ? '' : '<button class="btn" data-a="rate">환율</button>'}<button class="btn" data-a="settle">정산</button>`;
  v.innerHTML = `<div class="wide"><div class="c1">${bar()}<h1 class="dt1">경비</h1>${head}${check()}${kwLine()}</div>
<div class="c2"><section class="today"><div class="row"><h2 class="sp">${now ? '오늘 쓴 돈' : w === 'club' ? '모두 쓴 돈' : '쓴 것'}</h2>${now || w === 'club' ? `<b class="num">${!now && !st.noRate ? W(st.total) : total(list)}</b>` : ''}</div>${split || `${top.map(row).join('') || `<p class="sub" style="padding:14px 16px">${now ? '오늘은 아직 없습니다.' : '아직 없습니다.'}</p>`}${S.spends.length ? `<a class="more" href="#money/all">쓴 것 모두 보기${I('r')}</a>` : ''}`}</section><div class="go3">${btns}</div></div></div>`;
  fill(v);
}
// 카드로 낸 것은 며칠 뒤 확정된 원화를 적어야 정산이 맞는다. 잊지 않게 알리고 한 창에서 적는다
const kwLine = () => { const n = fin() ? 0 : M.noKrw(S.spends).length; return n ? `<div class="todo2 kw"><button data-a="kw">${mi('coin')}<span class="sp"><b>카드 결제 ${n}건, 원화 적기</b><small>카드사에 찍힌 금액으로 정산합니다</small></span>${I('r')}</button></div>` : ''; };
function kwForm() {
  const l = M.noKrw(S.spends), rate = M.rateOf(S.trip, S.moves); if (!l.length) return;
  sheet(`<h3>카드에서 빠져나간 원화</h3><p class="sub">카드사 앱에서 확정된 금액을 보고 적으세요. 아직 모르는 것은 비워 두면 됩니다.</p><form data-f="kw" autocomplete="off">${l.map(s => `<label class="f kwr"><span><b>${esc(s.title || s.cat)}</b><small class="num">${day(s.date)}, ${M.fm(s.amt, s.cur)}${way() === 'home' ? '' : `, ${esc(who(s.payer))}`}</small>${rate ? `<small class="num">어림 ${W(s.amt * rate)}</small>` : ''}</span><span class="amtin"><input name="k" data-id="${s.id}" inputmode="numeric" data-num placeholder="0" aria-label="${esc(s.title || s.cat)} 원화"><span>원</span></span></label>`).join('')}<button class="btn p savebar">저장</button></form>`);
}
// 모두 현지 돈이면 현지 돈 합계를 위에, 원을 아래에 작게. 원으로 낸 것이 섞이면 원 하나로
const both = x => { const l = ours(x), w = wsum(l); if (!l.length) return ''; return cur() !== 'KRW' && l.length && l.every(s => s.cur === cur() && won(s)) ? `${al(l.reduce((n, s) => n + s.amt, 0), cur())}<small>${w}</small>` : w; };
// 일정의 자세히 창에: 거기서 쓴 돈. 회원에게는 보이지 않는다
export function spentAt(i) {
  if (isMember()) return ''; const l = spentOn(i, S.items, S.spends).sort((a, b) => (a.time || '').localeCompare(b.time || '') || (a.title || '').localeCompare(b.title || '', 'ko')); if (!l.length) return '';
  return `<section class="today sp1">${band('쓴 돈', both(l))}${l.map(row).join('')}</section>`;
}
// 쓴 것 모두: 떠나기 전에 낸 예약과 여행 중에 쓴 것을 탭으로 나눈다. 한쪽만 있으면 탭을 두지 않는다
let pre = { t: '', on: false };
const halves = () => [S.spends.filter(s => s.date >= S.trip.from), S.spends.filter(s => s.date < S.trip.from)];
function all(v) {
  if (pre.t !== S.trip.id) pre = { t: S.trip.id, on: false };
  const [A, B] = halves(), two = A.length && B.length, list = !two ? S.spends : pre.on ? B : A;
  const tabs = two ? `<div class="chips two"><button data-a="stab" data-v="" aria-pressed="${!pre.on}">여행 중</button><button data-a="stab" data-v="1" aria-pressed="${pre.on}">여행 전 예약</button></div><dl class="rest"><dt>${pre.on ? '여행 전에 낸 돈' : '여행 중에 쓴 돈'}</dt><dd class="num">${wsum(list)}</dd></dl>` : '';
  v.innerHTML = `<a class="back" href="#money">${I('l')}경비</a><h1>쓴 것 모두</h1>${tabs}` + (M.byDate(list).map(([d, l]) => `<section class="today"><div class="row"><h2 class="sp">${day(d)} ${T.wday(d)}</h2><b class="num">${wsum(l)}</b></div>${l.map(row).join('')}</section>`).join('') || '<p class="blank">아직 쓴 돈이 없습니다.</p>');
}

// ── 쓴 돈 적기·고치기 ──
const ICON = { '식사': 'eat', '술·음료': 'drk', '골프': 'glf', '교통': 'car', '마사지': 'msg', '쇼핑': 'buy', '팁': 'tip', '용돈': 'pkt', '숙소·항공': 'bed', '그 밖': 'etc' };
let E = null; // {s: 고치는 것, rid: 영수증}
// 어느 일정에서 쓴 돈인지. 안 고르면 저절로 찾고, 무엇을 찾았는지 함께 보여 준다
const itName = i => [i.time, i.place && i.title && i.place !== i.title ? `${i.title}, ${i.place}` : i.place || i.title].filter(Boolean).join(' ');
function itemOpts(f) {
  const e = f?.item; if (!e?.options) return; const g = k => f[k].value.trim(), was = e.value, l = S.items.filter(i => i.date === g('date') || i.id === was).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')), a = itemOf({ date: g('date'), time: g('time'), title: g('title'), place: g('place'), cat: g('cat') }, S.items);
  e.innerHTML = `<option value="">${a ? `자동: ${esc(itName(a))}` : '자동: 맞는 일정 없음'}</option>${l.map(i => `<option value="${i.id}">${esc((i.date === g('date') ? '' : `${T.dnum(i.date)}일 `) + itName(i))}</option>`).join('')}<option value="none">일정에 넣지 않기</option>`; e.value = was === 'none' || l.some(i => i.id === was) ? was : '';
}
const chip = (n, val, t, on) => `<button type="button" data-a="pickc" data-n="${n}" data-v="${esc(val)}" aria-pressed="${on}">${esc(t)}</button>`;
function form(s, rid) {
  const isNew = !s.id, own = s.payer !== 'pub' && s.payer !== 'bank', parts = M.sharers(s, S.trip), ms = members(), kr = cur() === 'KRW', four = ms.every(m => m.name.length <= 3) ? ' four' : '';
  E = { s, rid };
  const w = way(), krw = kr ? '' : `${w === 'home' ? '' : `<label class="ck cd"><input type="checkbox" name="card"${s.card ?? (!!s.krw || w === 'club') ? ' checked' : ''}><span>카드로 냈음</span></label>`}<label class="f krw">카드에서 빠져나간 원화 <span>(나중에 적어도 됨)</span><input name="krw" inputmode="numeric" data-num value="${s.krw ? s.krw.toLocaleString('ko-KR') : ''}"></label>`, gift = `<label class="ck"><input type="checkbox" name="gift"${s.gift ? ' checked' : ''}><span>한턱낸 것이라 나누지 않음</span></label>`;
  const pay = w === 'home' ? `<p class="f">낸 돈</p><div class="chips">${chip('payer', 'pub', '현금', s.payer === 'pub')}${chip('payer', 'card', '카드', s.payer === 'card')}</div><div class="own">${krw}</div>`
    : w === 'homes' ? `<p class="f">낸 집</p><div class="chips">${M.homes(S.trip).map(h => { const v = h.ids.includes(s.payer) ? s.payer : h.ids[0]; return chip('payer', v, homeName(h), v === s.payer); }).join('')}</div><div class="own">${krw}${gift}</div>`
    : `<p class="f">낸 돈</p><div class="pay"><div><p>함께 모은 돈${kr ? '' : ` <span>(공금은 ${esc(U())}, 통장은 원)</span>`}</p><div class="chips">${chip('payer', 'pub', '공금', s.payer === 'pub')}${chip('payer', 'bank', '회비 통장', s.payer === 'bank')}</div></div><div><p>개인 돈 <span>(정산 때 돌려받음)</span></p><div class="chips${four}">${ms.map(m => chip('payer', m.id, m.name, m.id === s.payer)).join('')}</div><div class="own">${krw}${gift}</div></div></div>`;
  sheet(`<h3>${rid ? '영수증 금액 적기' : isNew ? '금액만 적기' : '쓴 돈 고치기'}</h3>${rid || s.rcp ? img(rid || s.rcp, null, 'whole') : ''}<form data-f="spend" data-own="${own ? 'own' : s.payer}" data-cur="${s.cur === 'KRW' ? 'KRW' : 'L'}" autocomplete="off">
<div class="f">낸 금액<span class="amtin"><input name="amt" inputmode="decimal" data-num value="${s.amt ? s.amt.toLocaleString('ko-KR') : ''}" placeholder="0" required aria-label="낸 금액">${kr ? '<span>원</span>' : `<button type="button" class="sw" role="switch" data-a="curt" aria-checked="${s.cur === 'KRW'}" aria-label="원으로 적기"><span>${esc(U())}</span><span>원</span></button>`}</span></div>
<p class="f">항목</p><div class="cats">${M.CATS.map(c => `<button type="button" data-a="pickc" data-n="cat" data-v="${c}" aria-pressed="${c === s.cat}"><img src="img/cat/${ICON[c]}.svg" alt="">${c}</button>`).join('')}</div>
${pay}
<label class="f">무엇에<input name="title" value="${esc(s.title)}" placeholder="비우면 항목 이름" maxlength="40"></label><label class="f">가게<input name="place" value="${esc(s.place)}" maxlength="60"></label>
<div class="f2"><label class="f">날짜<input type="date" name="date" value="${s.date}" required></label><label class="f">시각<input type="time" name="time" value="${esc(s.time || '')}"></label></div>
<label class="f">어느 일정 <span>(안 골라도 됨)</span><select name="item">${s.item ? `<option value="${esc(s.item)}"></option>` : '<option value=""></option>'}</select></label>
${w === 'home' ? '' : `<p class="f">함께 쓴 사람 <span>(빠진 사람은 눌러서 끄기)</span></p><div class="chips${four}" data-parts>${ms.map(m => `<button type="button" data-a="partc" data-v="${m.id}" aria-pressed="${parts.includes(m.id)}">${esc(m.name)}${I('ok')}</button>`).join('')}</div>`}
<input type="hidden" name="cat" value="${esc(s.cat)}"><input type="hidden" name="payer" value="${esc(s.payer)}"><input type="hidden" name="cur" value="${esc(s.cur)}"><button class="btn p savebar">저장</button></form>${rid ? `<button class="btn r" data-a="rdel" data-id="${rid}">이 영수증 지우기</button>` : isNew ? '' : `<button class="btn r" data-a="spdel" data-id="${s.id}">지우기</button>`}`);
  const f = $('#sheetIn form'); itemOpts(f); f.addEventListener('change', e => { if (e.target.name !== 'item') itemOpts(f); });
  fill($('#sheetIn')); if (isNew && !rid) $('[name=amt]').focus();
}
const blank = o => ({ date: today(), time: T.clockOf(T.now(), S.trip.tz), title: '', place: '', cat: '식사', amt: 0, cur: cur(), payer: way() === 'homes' ? S.trip.members[0].id : 'pub', parts: [], ...o });
// 회비로 쓰는 여행에서 현지 돈을 카드로 낸 것. 공금(현금)에서 빼면 남은 돈이 틀어지므로 누구 카드인지 먼저 묻는다
const byCard = q => q.r?.pay === 'card' && way() === 'club' && cur() !== 'KRW' && (q.r.cur || cur()) !== 'KRW';
// 원으로 낸 영수증은 바트 현금이 아니라 통장이나 카드에서 나간 것이다
const ofRcp = q => blank({ date: q.r?.date || q.date, time: q.r?.time || (q.r?.date && q.r.date !== q.date ? '' : q.time), ...(q.r?.cur === 'KRW' && cur() !== 'KRW' ? { cur: 'KRW', ...(way() === 'homes' ? {} : { payer: way() === 'home' ? 'card' : 'bank' }) } : q.r?.pay === 'card' ? (way() === 'home' ? { payer: 'card' } : way() === 'homes' ? { card: true } : {}) : {}), title: q.r?.title || '', place: q.r?.place || '', cat: q.r?.cat || '식사', amt: q.r?.total || 0 });
function look(s) {
  sheet(`<h3>${esc(s.title || s.cat)}</h3>${s.rcp ? img(s.rcp, null, 'whole') : ''}<dl><dt>금액</dt><dd class="num">${M.fm(s.amt, s.cur)}</dd>${won(s) ? `<dt>원으로</dt><dd class="num">${W(won(s))}</dd>` : ''}<dt>항목</dt><dd>${esc(s.cat)}</dd>${s.place ? `<dt>가게</dt><dd>${esc(s.place)}</dd>` : ''}<dt>날짜</dt><dd class="num">${day(s.date)} ${esc(s.time || '')}</dd><dt>낸 돈</dt><dd>${esc(who(s.payer))}</dd>${(i => i ? `<dt>일정</dt><dd>${esc(itName(i))}</dd>` : '')(itemOf(s, S.items))}</dl>`); fill($('#sheetIn'));
}
async function commit(keys, fn, msg, r, undo = true) {
  try { await change(keys, fn); } catch (e) { console.error(e); toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return; }
  closeSheet(); r(1); toast(msg, undo ? ['되돌리기', 'undo'] : null);
}

// ── 회비와 환전 ──
const mvName = m => m.kind === 'in' ? m.memo || '그 밖에 들어온 돈' : m.kind === 'fee' ? who(m.who) : cur() === 'KRW' ? '현금' : F(m.amt);
const band = (t, n) => `<div class="row"><h2 class="sp">${t}</h2><b class="num">${n}</b></div>`; // 합계는 어디서나 같은 띠로
// 회비는 한 사람에 한 줄. 누르면 언제 얼마씩 냈는지 펼쳐진다
const delB = (m, L) => L ? '' : `<button type="button" class="ed" data-a="mvdel" data-id="${m.id}">지우기</button>`;
function feeList(L) {
  const f = S.moves.filter(m => m.kind === 'fee'), ids = [...new Set([...S.trip.members.map(m => m.id), ...f.map(m => m.who)])].map(id => [id, f.filter(m => m.who === id).sort((x, y) => x.date < y.date ? 1 : -1)]).filter(x => x[1].length), etc = S.moves.filter(m => m.kind === 'in');
  return `${ids.length ? `<div class="men">${ids.map(([id, l]) => `<details class="man"><summary><b class="sp">${esc(who(id))}</b><b class="num">${W(l.reduce((x, m) => x + m.krw, 0))}</b></summary><div class="in">${l.map(m => `<div class="pay1"><span class="sp">${m.memo ? esc(m.memo) : day(m.date)}</span><span class="num">${W(m.krw)}</span>${delB(m, L)}</div>`).join('')}</div></details>`).join('')}</div>` : ''}${etc.length ? `<section class="today">${band('그 밖에 들어온 돈', W(etc.reduce((x, m) => x + m.krw, 0)))}<div class="men">${etc.map(m => `<div class="li"><span class="sp"><b>${esc(mvName(m))}</b><small class="num">${day(m.date)}</small></span><b class="num">${W(m.krw)}</b>${delB(m, L)}</div>`).join('')}</div></section>` : ''}`;
}
function moves(kind) {
  const fee = kind === 'fee', kr = cur() === 'KRW', club = way() === 'club', L = lock(), a = S.moves.filter(m => m.kind === kind || (fee && m.kind === 'in')).sort((x, y) => x.date < y.date ? 1 : -1), rate = M.rateOf(S.trip, S.moves), sum = k => a.filter(m => m.kind === k).reduce((x, m) => x + m.krw, 0);
  const got = a.reduce((x, m) => x + (m.kind === 'ex' ? m.amt || 0 : 0), 0), head = !a.length ? `<p class="sub">${fee ? '아직 걷은 회비가 없습니다.' : kr ? '통장에서 찾은 돈입니다.' : '원을 현지 돈으로 바꾼 것을 적습니다.'}</p>` : `<section class="today">${band(fee ? '모두 걷은 회비' : kr ? '모두 찾은 돈' : '모두 환전한 돈', W(sum(kind)))}${fee || kr ? '' : `<dl class="rest"><dt>받은 ${esc(U())}</dt><dd class="num">${al(got, cur())}</dd><dt>평균 환율</dt><dd class="num">1${esc(U())}에 ${rt(rate)}\u00a0원</dd></dl>`}</section>`;
  sheet(`<h3>${fee ? '회비' : kr ? '현금 찾기' : '환전'}</h3>${head}${fee ? feeList(L) : ''}
${L ? '' : `<details class="man addf"${a.length ? '' : ' open'}><summary><b class="sp">${fee ? '회비' : kr ? '찾은 돈' : '환전'} 넣기</b></summary><form data-f="move" data-k="${kind}" autocomplete="off">${fee ? `<p class="f">낸 사람</p><div class="chips">${chip('who', 'all', '모두 같은 금액', true)}${members().map(m => chip('who', m.id, m.name, false)).join('')}${chip('who', 'in', '이자·그 밖', false)}</div><input type="hidden" name="who" value="all">` : club ? `<p class="f">누구 돈으로 바꿨나요?</p><div class="chips">${chip('who', 'bank', '회비 통장', true)}${members().map(m => chip('who', m.id, m.name, false)).join('')}</div><p class="tip" data-own hidden>개인 돈으로 바꿔 공금에 넣은 것입니다. 통장은 그대로이고, 정산 때 돌려받을 돈에 들어갑니다.</p><input type="hidden" name="who" value="bank">` : ''}<label class="f"><span data-l>${fee ? '한 사람이 낸 금액' : club ? '통장에서 나간 돈' : '바꾼 원화'}</span><span class="amtin"><input name="krw" inputmode="numeric" data-num placeholder="0" required><span>원</span></span></label>${fee || kr ? '' : `<label class="f">받은 돈<span class="amtin"><input name="amt" inputmode="decimal" data-num placeholder="0" required><span>${esc(U())}</span></span></label>`}${fee ? '<label class="f" data-memo hidden>무슨 돈인가요<input name="memo" value="통장 이자" maxlength="30"></label>' : ''}<label class="f">날짜<input type="date" name="date" value="${today()}" required></label><button class="btn p" style="margin-top:16px">넣기</button></form></details>`}
${a.length && !fee ? `<div class="men">${a.map(m => `<div class="li"><span class="sp"><b>${esc(mvName(m))}</b><small class="num">${day(m.date)}${m.who ? `, ${esc(who(m.who))} 개인 돈` : club ? ', 회비 통장에서' : ''}</small></span><span class="num rr"><b>${W(m.krw)}</b>${m.kind === 'ex' && m.amt && !kr ? `<small>1${esc(U())}에 ${rt(m.krw / m.amt)}\u00a0원</small>` : ''}</span>${delB(m, L)}</div>`).join('')}</div>` : ''}`);
}
// ── 정산 ──
const COL = ['#58308f', '#9a78c9', '#c9b5e4', '#2f7d8c', '#8fb07a', '#b9b3c2'];
// 원형 그림: 맨 위에서 오른쪽으로 큰 것부터. 조각이 9%보다 작으면 글씨가 안 들어가 아래 줄의 %로만 본다
function ring(a, pc) {
  const all = a.reduce((x, y) => x + y, 0), R = 74, C = 2 * Math.PI * R, gap = a.length > 1 ? 2.5 : 0; let at = 0; if (!(all > 0)) return '';
  const p = a.map((v, i) => { const f = v / all, m = (at + f / 2) * 2 * Math.PI - Math.PI / 2, o = { arc: `<circle r="${R}" stroke="${COL[i]}" stroke-dasharray="${Math.max(f * C - gap, 1).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-at * C - gap / 2).toFixed(2)}"/>`, t: pc[i] < 9 ? '' : `<text x="${(R * Math.cos(m)).toFixed(1)}" y="${(R * Math.sin(m)).toFixed(1)}" fill="${i === 0 || i === 3 ? '#fff' : '#241b33'}">${pc[i]}%</text>` }; at += f; return o; });
  return `<svg class="ring num" viewBox="-100 -100 200 200" aria-hidden="true"><g transform="rotate(-90)" fill="none" stroke-width="46">${p.map(x => x.arc).join('')}</g>${p.map(x => x.t).join('')}<text class="mid1" y="-10">어디에</text><text class="mid1" y="12">썼나</text></svg>`;
}
function settle() {
  const s = M.settle(S.trip, S.spends, S.moves); if (s.noRate) return lock() ? lockSheet() : askRate();
  const a = Object.entries(s.cat).sort((x, y) => y[1] - x[1]), top = a.length > 6 ? [...a.slice(0, 5), ['나머지', a.slice(5).reduce((x, y) => x + y[1], 0)]] : a;
  const pc = M.percents(top.map(x => x[1]));
  sheet(`<h3>${way() === 'home' ? '쓴 돈' : '정산'}</h3><section class="today">${band(status(S.trip, T.now()) === 'past' ? '모두 쓴 돈' : '지금까지 쓴 돈', W(s.total))}</section>${top.length ? `${ring(top.map(x => x[1]), pc)}<div class="key">${top.map((x, i) => `<div><i style="background:${COL[i]}"></i>${esc(x[0])}<small class="num">${pc[i]}%</small><span class="num">${W(x[1])}</span></div>`).join('')}</div>` : ''}${way() === 'home' ? '' : `<button class="btn p" style="margin-top:18px" data-a="table">${way() === 'homes' ? '집끼리 주고받을 돈 보기' : fin() ? '정산 결과 보기' : '돌려준 돈과 남은 돈 보기'}</button>`}`);
}
const askRate = () => sheet(`<h3>환율</h3><p>${esc(josa(U(), '을', '를'))} 원으로 바꿀 때 씁니다.</p><form data-f="rate"><label class="f">1${esc(U())}에<span class="amtin"><input name="rate" inputmode="decimal" value="${S.trip.rate || ''}" placeholder="0" required><span>원</span></span></label><button class="btn p" style="margin-top:16px">저장</button></form>`);
const OFF = '<p class="warn">명단에 없는 사람이 낸 돈이 있어 정산이 맞지 않습니다. [쓴 것 모두 보기]와 [회비]에서 "이름 없음"이나 빠진 사람을 찾아 고쳐 주세요.</p>';
function tableHomes(v, s) {
  const mem = isMember(), res = mem && S.trip.res; if (res) s = res; const h = res || M.settleHomes(S.trip, s), nm = no => esc(homeName(h.rows.find(r => r.no === no)));
  v.innerHTML = `<a class="back" href="${mem ? '#all' : '#money'}">${I('l')}${mem ? '전체' : '경비'}</a><h1>${mem ? '정산 결과' : '집끼리 정산'}</h1>` + (s.off && !mem ? OFF : '') + (s.noRate ? (mem ? '<p class="blank">총무가 아직 정산하는 중입니다.</p>' : '<p class="blank">환율을 먼저 적어 주세요.</p><button class="btn p" data-a="rate">환율 적기</button>') : `<section class="chk">${h.pays.map(p => `<div class="give"><span class="sp"><b>${nm(p.from)}</b>에서 <b>${nm(p.to)}</b>로</span><b class="num">${W(p.krw)}</b></div>`).join('') || '<p>주고받을 돈이 없습니다.</p>'}</section><section class="today"><div class="row"><h2 class="sp">집마다 계산</h2></div><div class="men">${h.rows.map(r => { const g = `<span class="sub">${r.get ? (r.get < 0 ? '더 낼 돈' : '받을 돈') : '주고받을 돈'}</span><b class="num${r.get < 0 ? ' neg' : ''}">${r.get ? W(Math.abs(r.get)) : '없음'}</b>`, who = `<p class="sub sm">${r.ids.map(id => esc(nameOf(id)) + ({ 0.5: ' 절반', 0: ' 안 냄' }[S.trip.members.find(m => m.id === id).w] || '')).join(', ')}</p>`; return mem ? `<div class="li"><span class="sp"><b>${nm(r.no)}</b></span>${g}</div>` : `<details class="man"><summary><b class="sp">${nm(r.no)}</b>${g}</summary><div class="in">${who}<dl><dt>낸 돈</dt><dd class="num">${W(r.paid)}</dd><dt>이 집 몫</dt><dd class="num">${W(r.share)}</dd></dl></div></details>`; }).join('')}</div></section>${mem ? '' : '<button class="btn" style="margin-top:22px" data-a="sendSettle">카톡으로 보내기</button>'}`);
}
// 정산하고 돌려준 돈과 '정산 마침'. 정산은 돌아온 뒤에 하는 일이라 지난 여행의 잠금과 상관없이 적는다
const fin = () => S.moves.find(m => m.kind === 'fin'), pays = () => S.moves.filter(m => m.kind === 'pay').sort((a, b) => a.date < b.date ? -1 : 1), paid = m => m.amt ? F(m.amt) : W(m.krw);
// 한 사람에 한 줄. 누르면 언제 왜 줬는지 펼쳐진다(같은 사람에게 여러 번 줘도 합쳐서 한 줄)
const payBy = () => [...new Set(pays().map(m => m.who))].map(id => { const a = pays().filter(m => m.who === id), k = a.reduce((x, m) => x + (m.amt || 0), 0), w = a.reduce((x, m) => x + (m.amt ? 0 : m.krw || 0), 0); return { id, a, k, w, sum: [k ? F(k) : '', w ? W(w) : ''].filter(Boolean).join(' + ') }; });
const payList = done => payBy().map(p => `<details class="man"><summary><span class="sp"><b>${esc(who(p.id))}</b><small class="num">${[...new Set(p.a.map(m => day(m.date)))].join(', ')}</small></span><b class="num">${p.w ? p.sum : al(p.k, cur())}</b></summary><div class="in">${p.a.map(m => `<div class="pay1"><span class="sp">${m.memo ? esc(m.memo) : '까닭을 적지 않았습니다'}<small class="num">${day(m.date)}, ${m.amt ? '공금에서' : '회비 통장에서'} ${paid(m)}</small></span>${done ? '' : `<button type="button" class="ed" data-a="pbdel" data-id="${m.id}">지우기</button>`}</div>`).join('')}</div></details>`).join('');
const rest = rate => { const c = M.cash(S.spends, S.moves); return `<dl class="rest"><dt>회비 통장</dt><dd class="num">${W(M.bank(S.spends, S.moves))}</dd><dt>${rate && c && cur() !== 'KRW' ? `<button class="go1" data-a="rinfo">남은 ${esc(U())}${I('r')}</button>` : cur() === 'KRW' ? '현금' : '남은 ' + esc(U())}</dt><dd class="num">${rate && c && cur() !== 'KRW' ? `<button class="rv" data-a="rinfo" aria-label="${F(c)}, ${W(c * rate)}. 환율 보기"><span>${al(c, cur())}</span><small>${W(c * rate)}</small></button>` : al(c, cur())}</dd></dl>`; };
// 남은 현지 돈을 누르면: 얼마로 쳐서 원이 되었는지
function rateInfo() {
  const c = M.cash(S.spends, S.moves), r = M.rateOf(S.trip, S.moves), ex = S.moves.filter(m => m.kind === 'ex' && m.amt), a = ex.length, q = sell(); if (!r) return;
  sheet(`<h3>남은 ${esc(U())}</h3><dl><dt>남은 돈</dt><dd class="num">${F(c)}</dd>${q ? `<dt>팔 때 환율</dt><dd class="num">1${esc(U())}에 ${rt(q.r)}\u00a0원</dd><dt>팔면 받는 돈</dt><dd class="num">${W(c * q.r)}</dd>` : ''}<dt>${a ? '살 때 환율 (평균)' : '적어 둔 환율'}</dt><dd class="num">1${esc(U())}에 ${rt(r)}\u00a0원</dd><dt>${a ? '살 때 값으로' : '원으로'}</dt><dd class="num">${W(c * r)}</dd></dl><p class="tip num">${q ? `${day(q.d)} 기준 환율 ${rt(q.base)}\u00a0원에서 하나은행이 현찰을 살 때 빼는 ${+(q.cut * 100).toFixed(2)}%를 뺀 어림입니다. 은행과 날짜에 따라 조금 다릅니다.` : '은행에 되팔면 이보다 적게 받습니다.'}</p>`);
}
function payForm() {
  const kr = cur() === 'KRW'; sheet(`<h3>돌려준 돈 적기</h3><form data-f="pay" data-own="pub" autocomplete="off"><p class="f">받은 사람</p><div class="chips">${members().map(m => chip('who', m.id, m.name, false)).join('')}</div><input type="hidden" name="who" value=""><p class="f">어느 돈으로 줬나요?</p><div class="chips">${chip('from', 'pub', kr ? '현금' : `공금 (${esc(U())})`, true)}${chip('from', 'bank', '회비 통장 (원)', false)}</div><input type="hidden" name="from" value="pub"><label class="f">금액<span class="amtin"><input name="amt" inputmode="decimal" data-num placeholder="0" required><span data-u>${esc(kr ? '원' : U())}</span></span></label><label class="f">까닭<input name="memo" maxlength="60" placeholder="비워도 됩니다"></label><label class="f">날짜<input type="date" name="date" value="${T.dayOf(T.now(), S.trip.homeTz)}" required></label><button class="btn p" style="margin-top:16px">넣기</button></form>`);
}
// 돌려줄 돈을 이미 돌려줬으면 남은 공금은 모두의 것이라 똑같이 나눈다
const soldAt = s => `남은 ${esc(josa(U(), '은', '는'))} 은행에 팔 때 값(1${esc(U())}에 ${rt(s.sell)}\u00a0원)으로 셌습니다.`;
const even = s => { const n = s.n || 1, few = s.n < members().length; return `<section class="today"><div class="row"><h2 class="sp">${s.left < 0 ? '모자란 돈' : '남은 돈을 나눈다면'}</h2></div><dl class="rest"><dt>${few ? '회비 낸 ' : ''}${n}명이 똑같이, 한 사람에</dt><dd class="num">${W(Math.abs(s.left) / n)}</dd></dl>${s.left < 0 ? '' : '<p class="sub" style="padding:0 16px">꼭 나누지 않아도 됩니다. 남겨 두었다가 다음 여행에 써도 됩니다.</p>'}${s.sell ? `<p class="sub num" style="padding:6px 16px 0">${soldAt(s)}</p>` : ''}</section>`; };
const some = r => r.fee || r.paid || r.share || r.back; // 돈이 오간 사람만
function table(v) {
  const s = calcAll(); fresh(() => table(v)); if (way() === 'home') return go('#money'); if (way() === 'homes') return tableHomes(v, s);
  const f = fin(), calc = s.noRate ? '' : `<section class="today"><div class="row"><h2 class="sp">${s.left < 0 ? '더 낼 돈' : '남은 돈을 나눈다면'}</h2></div>${s.left < 0 ? '' : '<p class="sub" style="padding:8px 16px 0">꼭 나누지 않아도 됩니다. 남겨 두었다가 다음 여행에 써도 됩니다.</p>'}</section><div class="men">${s.rows.filter(some).map(r => `<details class="man"><summary><b class="sp">${esc(who(r.id))}</b>${r.get < 0 ? `<span class="sub">더 낼 돈</span>` : ''}<b class="num${r.get < 0 ? ' neg' : ''}">${W(Math.abs(r.get))}</b></summary><div class="in"><dl><dt>낸 회비</dt><dd class="num">${W(r.fee)}</dd>${r.paid ? `<dt>개인 돈으로 낸 것</dt><dd class="num">${W(r.paid)}</dd>` : ''}${r.inc ? `<dt>이자·그 밖 몫</dt><dd class="num">${W(r.inc)}</dd>` : ''}<dt>쓴 돈 중 내 몫</dt><dd class="num">${W(r.share)}</dd>${r.cut > 0 ? `<dt>남은 ${esc(josa(U(), '을', '를'))} 팔 때 줄어드는 몫</dt><dd class="num">${W(r.cut)}</dd>` : ''}${r.back ? `<dt>이미 돌려준 돈</dt><dd class="num">${W(r.back)}</dd>` : ''}</dl></div></details>`).join('')}</div>${cur() === 'KRW' || !s.rate ? '' : `<p class="tip num">1${esc(josa(U(), '은', '는'))} ${rt(s.rate)}\u00a0원으로 셌습니다.${s.sell ? ' ' + soldAt(s) : ''}</p>`}`;
  const send = '<button class="btn" data-a="sendSettle">카톡으로 보내기</button>', given = d => pays().length || !d ? `<section class="today"><div class="row"><h2 class="sp">돌려준 돈</h2></div>${pays().length ? `<div class="paid">${payList(d)}</div>` : ''}${d ? '' : '<button class="more" data-a="payback">돌려준 돈 적기' + I('r') + '</button>'}</section>` : '';
  v.innerHTML = `<a class="back" href="#money">${I('l')}경비</a><h1>${f ? '정산 결과' : '정산'}</h1>` + (s.off ? OFF : '') + (s.noRate ? '<p class="blank">환율을 먼저 적어 주세요.</p><button class="btn p" data-a="settle">환율 적기</button>'
    : f ? `<p class="sub num" style="margin-top:8px">${day(f.date)}에 정산을 마쳤습니다.</p><section class="today"><div class="row"><h2 class="sp">남겨 둔 공금</h2></div>${rest()}</section>${given(true)}<div class="stack">${send}</div>${even(s)}<div class="stack"><button class="btn" data-a="unfin">정산 다시 열기</button></div>`
    : `${pays().length ? given(false) + even(s) : calc + given(false)}<div class="stack"><button class="btn p" data-a="fin">정산 마치기</button>${send}</div>`);
}
function pick(f, n, v) {
  const set = (k, x) => { f[k].value = x; f.querySelectorAll(`[data-n=${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === x)); };
  const was = f.payer?.value, c0 = f.cur?.value; set(n, v);
  if (f.dataset.f === 'move') { const own = f.querySelector('[data-own]'), l = f.querySelector('[data-l]'), m = f.querySelector('[data-memo]'); if (own) { own.hidden = v === 'bank'; l.textContent = v === 'bank' ? '통장에서 나간 돈' : '바꾼 원화'; } if (m) { m.hidden = v !== 'in'; l.textContent = v === 'in' ? '들어온 금액' : '한 사람이 낸 금액'; } }
  if (f.dataset.f === 'pay' && n === 'from') f.querySelector('[data-u]').textContent = v === 'bank' ? '원' : U();
  if (!f.payer) return;
  // 공금(현금)은 현지 돈, 회비 통장은 원으로만 센다. 한쪽을 고르면 다른 쪽을 맞춘다
  const p = f.payer.value;
  if (n === 'payer') { if (p === 'bank') set('cur', 'KRW'); else if (p === 'pub' || was === 'bank') set('cur', cur()); }
  if (n === 'cur' && cur() !== 'KRW') { if (v === 'KRW' && p === 'pub') set('payer', way() === 'home' ? 'card' : 'bank'); else if (v !== 'KRW' && p === 'bank') set('payer', 'pub'); }
  // 영수증의 바트 금액이 그대로 원이 되지 않게, 돈 종류가 바뀌면 그 돈의 금액을 새로 적는다(되돌리면 전에 적은 금액)
  const c1 = f.cur.value; if (n === 'payer' && c1 !== c0 && (E?.rid || E?.s.id)) { f.dataset['a' + c0] = f.amt.value; f.amt.value = f.dataset['a' + c1] ?? (c1 === 'KRW' ? f.krw?.value || '' : ''); if (!f.amt.value) { toast(c1 === 'KRW' ? '통장에서 빠져나간 금액을 원으로 적어 주세요' : `금액을 ${U()}로 적어 주세요`); f.amt.focus(); } }
  f.dataset.own = ['pub', 'bank'].includes(f.payer.value) ? f.payer.value : 'own'; f.dataset.cur = f.cur.value === 'KRW' ? 'KRW' : 'L'; $('.sw', f)?.setAttribute('aria-checked', f.cur.value === 'KRW'); if (n === 'cat') itemOpts(f);
}
export const acts = {
  kw: kwForm, rinfo: rateInfo, sgo: b => { pre = { t: S.trip.id, on: !!b.dataset.v }; go('#money/all'); }, stab: (b, r) => { pre.on = !!b.dataset.v; r(1); scrollTo(0, 0); }, sp: () => form(blank()),
  spend: b => { const s = S.spends.find(x => x.id === b.dataset.id); if (s) lock() ? look(s) : form(s); },
  pickc: b => pick(b.closest('form'), b.dataset.n, b.dataset.v),
  curt: b => { const f = b.closest('form'); pick(f, 'cur', f.cur.value === 'KRW' ? cur() : 'KRW'); },
  rate: () => lock() ? lockSheet() : askRate(),
  partc: b => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
  spdel: (b, r) => commit(['spends'], () => { S.spends = S.spends.filter(s => s.id !== b.dataset.id); }, '지웠습니다', r),
  ryes: (b, r) => { const q = S.rcps.find(x => x.id === b.dataset.id); if (!q || q.st !== 'ask') return; commit(['spends', 'rcps'], () => { S.spends = S.spends.filter(x => x.id !== M.rcpId(q.id)); S.spends.push({ ...ofRcp(q), id: M.rcpId(q.id), rate: M.rateOf(S.trip, S.moves), rcp: q.id, ...(q.sec ? { sec: q.sec } : {}) }); S.rcps = S.rcps.filter(x => x !== q); }, `${q.r.title || '영수증'} ${M.fm(q.r.total, q.r.cur || cur())} ${ofRcp(q).date === today() ? '' : day(ofRcp(q).date) + '에 '}적었습니다`, r); },
  ragain: b => { b.disabled = true; return again(b.dataset.id); },
  rfix: b => { const q = S.rcps.find(x => x.id === b.dataset.id); if (q) form(byCard(q) ? { ...ofRcp(q), payer: chiefOf(S.trip) } : ofRcp(q), q.id); },
  rdel: (b, r) => commit(['rcps'], () => { S.rcps = S.rcps.filter(x => x.id !== b.dataset.id); }, '영수증을 지웠습니다', r),
  rview: async b => { const p = await pic(b.dataset.id); if (!p) return; const u = URL.createObjectURL(p), d = document.createElement('dialog'); d.className = 'big'; d.innerHTML = `<img src="${u}" alt="영수증 사진"><button class="btn p">닫기</button>`; document.body.append(d); d.addEventListener('close', () => { URL.revokeObjectURL(u); d.remove(); }); d.addEventListener('click', () => d.close()); d.showModal(); },
  payback: payForm,
  pbdel: (b, r) => commit(['moves'], () => { S.moves = S.moves.filter(m => m.id !== b.dataset.id); }, '지웠습니다', r),
  fin: () => { const n = payBy().length; sheet(`<h3>정산을 마칠까요?</h3><p>${n ? `${n}명에게 돌려준 돈과 남은 공금을 정산 결과로 남깁니다.` : '돌려준 돈을 적지 않았습니다. 돌려줄 돈이 없었으면 그대로 마치면 됩니다.'}</p>${rest()}<p class="tip">남은 공금은 다음을 위해 남겨 둔 돈으로 봅니다. 나중에 다시 열 수 있습니다.</p><button class="btn p" style="margin-top:14px" data-a="finok">정산 마치기</button>`); },
  finok: (b, r) => commit(['moves'], () => { S.moves = [...S.moves.filter(m => m.kind !== 'fin'), { id: 'fin', kind: 'fin', date: T.dayOf(T.now(), S.trip.homeTz) }]; }, '정산을 마쳤습니다', r),
  unfin: (b, r) => commit(['moves'], () => { S.moves = S.moves.filter(m => m.kind !== 'fin'); }, '정산을 다시 열었습니다', r),
  fee: () => moves('fee'), ex: () => moves('ex'), settle, table: () => go('#money/settle'),
  mvdel: (b, r) => commit(['moves'], () => { S.moves = S.moves.filter(m => m.id !== b.dataset.id); }, '지웠습니다', r),
  sendSettle: async () => { const s = calcAll(), t = `[${S.trip.name}] 정산\n` + (way() === 'club' && (fin() || pays().length) ? [...payBy().map(p => `${who(p.id)}: ${p.sum} 받음`), `${fin() ? '남겨 둔' : '남은'} 공금: 통장 ${W(M.bank(S.spends, S.moves))}${cur() === 'KRW' ? ', 현금' : ' +'} ${F(M.cash(S.spends, S.moves))}`].join('\n') : way() === 'homes' ? (h => h.pays.map(p => `${homeName(h.rows.find(r => r.no === p.from))}에서 ${homeName(h.rows.find(r => r.no === p.to))}로 ${W(p.krw)}`).join('\n') || '주고받을 돈이 없습니다')(M.settleHomes(S.trip, s)) : (s.left < 0 ? '' : '남은 돈을 나눈다면\n') + s.rows.map(r => `${who(r.id)}: ${r.get < 0 ? '더 낼 돈 ' : ''}${W(Math.abs(r.get))}`).join('\n')); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('복사했습니다. 카톡에 붙여 넣으세요.'); } } catch (e) { if (e.name !== 'AbortError') toast('보내지 못했습니다'); } }
};
export const forms = {
  kw: (f, r) => {
    const rate = M.rateOf(S.trip, S.moves), a = [...f.querySelectorAll('[name=k]')].filter(i => i.value.trim()).map(i => ({ i, id: i.dataset.id, n: M.num(i.value), s: S.spends.find(s => s.id === i.dataset.id) })).filter(x => x.s);
    if (!a.length) return void toast('적은 금액이 없습니다'); const bad = a.find(x => !x.n); if (bad) { bad.i.focus(); return void toast('금액을 숫자로 적어 주세요'); }
    // 0을 하나 더 적은 것 같은 실수를 한 번 묻는다
    const odd = a.find(x => rate && (x.n > x.s.amt * rate * 1.5 || x.n < x.s.amt * rate / 1.5)), k = a.map(x => x.id + x.n).join(); if (odd && f.dataset.ok !== k) { f.dataset.ok = k; odd.i.focus(); return void toast(`${odd.s.title || odd.s.cat}: 어림 금액과 많이 다릅니다. 맞으면 [저장]을 한 번 더 누르세요.`); }
    const m = new Map(a.map(x => [x.id, x.n])); commit(['spends'], () => { S.spends = S.spends.map(s => m.has(s.id) ? { ...s, krw: m.get(s.id) } : s); }, `원화 ${a.length}건을 적었습니다`, r);
  },
  spend: (f, r) => {
    const amt = M.num(f.amt.value), g = k => f[k].value.trim(), { s, rid } = E, own = f.dataset.own === 'own';
    if (!amt) return void toast('금액을 숫자로 적어 주세요');
    const on = [...f.querySelectorAll('[data-parts] [aria-pressed=true]')].map(b => b.dataset.v); if (!on.length && way() !== 'home') return void toast('함께 쓴 사람을 한 명 이상 골라 주세요');
    const base = M.present(S.trip, g('date')), same = on.length === base.length && base.every(x => on.includes(x)), card = own && f.card && g('cur') !== 'KRW' ? f.card.checked : undefined, krw = own && f.krw && g('cur') !== 'KRW' && card !== false ? M.num(f.krw.value) : null;
    // 날짜를 바꿔 그날 있던 사람이 달라져도, 사람을 직접 고르지 않았으면 '그날 있던 사람 모두'로 둔다
    const auto = !(s.parts || []).length && on.length === M.sharers(s, S.trip).length && M.sharers(s, S.trip).every(x => on.includes(x));
    const n = { ...s, amt, cat: g('cat'), payer: g('payer'), cur: g('cur'), title: g('title'), place: g('place'), date: g('date'), time: g('time'), parts: same || auto || way() === 'home' ? [] : on, gift: own && !!f.gift?.checked, krw: krw || undefined, card, item: g('item') || undefined, rate: s.rate ?? M.rateOf(S.trip, S.moves) };
    if (rid) n.rcp = rid;
    commit(rid ? ['spends', 'rcps'] : ['spends'], () => { if (s.id) {
      // 창을 열어 둔 사이 다른 폰이 고친 칸은 살리고, 여기서 바꾼 칸만 적는다. 그사이 지워졌으면 다시 넣는다
      const now = S.spends.find(x => x.id === s.id), o = { ...(now || n) }; if (now) for (const k in n) if (JSON.stringify(n[k]) !== JSON.stringify(s[k])) o[k] = n[k]; S.spends = now ? S.spends.map(x => x === now ? o : x) : [...S.spends, o];
    } else { const id = rid ? M.rcpId(rid) : uid(); S.spends = [...S.spends.filter(x => x.id !== id), { ...n, id }]; } if (rid) S.rcps = S.rcps.filter(x => x.id !== rid); }, s.id ? '고쳤습니다' : `${M.fm(amt, n.cur)} 적었습니다`, r);
  },
  move: (f, r) => {
    const k = f.dataset.k, krw = M.num(f.krw.value), amt = k === 'ex' ? (cur() === 'KRW' ? krw : M.num(f.amt.value)) : 0, date = f.date.value; if (!krw || (k === 'ex' && !amt)) return void toast('금액을 숫자로 적어 주세요');
    commit(['moves'], () => { const w0 = f.who?.value; if (k === 'ex') S.moves.push({ id: uid(), date, kind: 'ex', krw, amt, ...(w0 && w0 !== 'bank' ? { who: w0 } : {}) }); else if (w0 === 'in') S.moves.push({ id: uid(), date, kind: 'in', krw, memo: f.memo.value.trim() }); else (f.who.value === 'all' ? S.trip.members.map(m => m.id) : [f.who.value]).forEach(w => S.moves.push({ id: uid(), date, kind: 'fee', who: w, krw })); }, k === 'ex' ? '환전을 적었습니다' : f.who.value === 'in' ? '들어온 돈을 적었습니다' : '회비를 적었습니다', r);
  },
  pay: (f, r) => {
    const n = M.num(f.amt.value), w = f.who.value, bank = f.from.value === 'bank'; if (!w) return void toast('받은 사람을 골라 주세요'); if (!n) return void toast('금액을 숫자로 적어 주세요');
    commit(['moves'], () => { S.moves.push({ id: uid(), date: f.date.value, kind: 'pay', who: w, memo: f.memo.value.trim(), ...(bank ? { krw: n } : { amt: n }) }); }, `${who(w)}에게 준 ${bank ? W(n) : F(n)}을 적었습니다`, r);
  },
  rate: async (f, r) => { const n = +f.rate.value.replace(/,/g, '').trim(); if (!(n > 0)) return void toast('숫자로 적어 주세요'); try { await saveTrip({ ...S.trip, rate: n }, G.people); } catch { return void toast('저장하지 못했습니다'); } r(1); settle(); }
};
