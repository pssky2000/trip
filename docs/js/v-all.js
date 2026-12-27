// 전체: 찾기, 한 줄 계산기, 다섯 가지, 준비와 관리
import { line as syncLine } from './v-sync.js';
import { connected, api, info } from './sync.js';
import { tables } from './table.js';
import { maker } from './autobook.js';
import { S, G, change, members, uid, openTrip, readTrip, saveTrip, addPhoto, photo, pic, doc } from './store.js';
import { PER_TRIP, status, locked, when, solo } from './data.js';
import * as T from './time.js';
import * as M from './money.js';
import * as R from './more.js';
import { bar } from './v-trips.js';
import { look as lookDevs } from './v-invite.js';
import { chiefOf, isChief, isMember, canSee, setAs, viewing, meId } from './me.js';
import { fakeDoc, fakePhoto, shrink } from './doc.js';
import { top, fill } from './v-more.js';
import { history as fxHistory, shape } from './fxhist.js';
import { sellR, sellReady } from './v-money.js';
import { I, mi, $, esc, sheet, closeSheet, toast, send, go, telAttr } from './ui.js';
const st = () => status(S.trip, T.now()), lock = () => locked(S.trip, T.now()), day = d => `${T.mnum(d)}월 ${T.dnum(d)}일`, golf = () => R.isGolf(S.trip, S.items, S.scores);
const store = async (keys, fn, msg, r) => { try { await change(keys, fn); } catch (e) { console.error(e); toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return; } closeSheet(); r(1); toast(msg, ['되돌리기', 'undo']); };
const setTrip = async o => { try { await saveTrip({ ...S.trip, ...o }, G.people); return true; } catch (e) { console.error(e); toast('저장하지 못했습니다. 다시 눌러 주세요.'); return false; } };

// ── 한 줄 계산기 ──
let fx = { t: '', v: '', back: false }; const BASE = { JPY: 10000, VND: 100000, PHP: 1000, THB: 1000, TWD: 1000, CNY: 100, MYR: 100, SGD: 100, USD: 100 };
function fxOut() { const r = M.rateOf(S.trip, S.moves), n = M.num(fx.v); return n === null || !r ? '' : fx.back ? `${(n / r).toLocaleString('ko-KR', { maximumFractionDigits: n / r < 100 ? 2 : 0 })}${M.unit(S.trip.cur)}` : `${Math.round(n * r).toLocaleString('ko-KR')}\u00a0원`; }
function calc() {
  const c = S.trip.cur, r = M.rateOf(S.trip, S.moves), u = M.unit(c); if (c === 'KRW') return ''; if (!r) return isMember() || lock() ? '' : `<div class="fx"><div><span class="sp">환율을 적으면 계산기가 나옵니다</span><button class="ed" data-a="rate">적기</button></div></div>`;
  if (fx.t !== S.trip.id) fx = { t: S.trip.id, v: (BASE[c] || 100).toLocaleString('ko-KR'), back: false }; const rt = r < 1 ? +r.toPrecision(3) : r.toFixed(2);
  return `<div class="fx"><div><label><input inputmode="decimal" value="${esc(fx.v)}" data-num data-i="fx" aria-label="${fx.back ? '원' : u} 금액"><span>${fx.back ? '원' : esc(u)}</span></label><button data-a="fxsw" aria-label="${fx.back ? esc(u) : '원'}으로 바꿔 적기">${I('swap')}</button><output class="num">${fxOut()}</output></div><button class="fxl" data-a="fxh"><small class="num sp">1${esc(u)} ${rt}\u00a0원, ${S.moves.some(m => m.kind === 'ex') ? '우리가 환전한 값' : '적어 둔 환율'}</small><b>환율 흐름</b></button></div>`;
}
async function fxFlow() {
  const c = S.trip.cur, u = M.unit(c), head = '<h3>환율 흐름</h3>', b = sheet(head + '<div class="wait" role="status"><span class="spin"></span><b>환율을 받는 중입니다</b></div>'); let p;
  try { p = await fxHistory(c, Date.now()); } catch (e) { console.error(e); if ($('.wait', b)) sheet(head + '<p class="warn">환율을 받지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.</p>'); return; }
  if (!$('.wait', b)) return; // 기다리는 사이에 창을 닫았다
  const k = p.at(-1)[1] < 1 ? 100 : 1, f = n => (n * k).toFixed(2), W = Math.max(240, b.clientWidth - 40), H = 170, s = shape(p, W, H), mine = M.rateOf(S.trip, S.moves), hiD = p.find(x => x[1] === s.hi)[0], loD = p.find(x => x[1] === s.lo)[0];
  sheet(`${head}<p class="sub" id="fxd"></p><p class="fxn num" id="fxn"></p><svg class="fxg" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 석 달. 가장 높은 날 ${day(hiD)} ${f(s.hi)}\u00a0원, 가장 낮은 날 ${day(loD)} ${f(s.lo)}\u00a0원"><path class="gl" d="M0 10H${W}M0 ${H - 10}H${W}"/><path class="ln1" d="M${s.at.map(a => a.map(n => n.toFixed(1)).join(' ')).join('L')}"/><path class="cr" id="fxc"/><circle r="6" id="fxo"/></svg><div class="row sub sm num"><span class="sp">${day(p[0][0])}</span><span>${day(p.at(-1)[0])}</span></div><dl><dt>가장 비쌌던 날</dt><dd class="num">${day(hiD)} ${f(s.hi)}\u00a0원</dd><dt>가장 쌌던 날</dt><dd class="num">${day(loD)} ${f(s.lo)}\u00a0원</dd>${mine ? `<dt>${S.moves.some(m => m.kind === 'ex') ? '우리가 환전한 값' : '적어 둔 환율'}</dt><dd class="num">${f(mine)}\u00a0원</dd>` : ''}</dl><p class="tip">은행끼리 쓰는 기준 환율입니다. 실제로 바꿀 때는 수수료가 붙어 더 비쌉니다.</p>`);
  const g = $('.fxg', b), put = i => { const [x, y] = s.at[i]; $('#fxd').textContent = `${day(p[i][0])}${i === p.length - 1 ? ', 가장 최근' : ''}`; $('#fxn').textContent = `${k}${u} ${f(p[i][1])}\u00a0원`; $('#fxc').setAttribute('d', `M${x} 0V${H}`); $('#fxo').setAttribute('cx', x); $('#fxo').setAttribute('cy', y); };
  const mv = e => { const r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; put(s.at.reduce((m, a, i) => Math.abs(a[0] - x) < Math.abs(s.at[m][0] - x) ? i : m, 0)); };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerdown', mv); put(p.length - 1);
}
const VER = document.querySelector('meta[name=ver]')?.content || ''; // 배포한 것에만 있다
export function render(v) {
  const s = st(), past = s === 'past', mem = isMember(), // 다녀온 뒤에는 계산기·번역·교통을 쓸 일이 없다
     f = (h, k, t) => `<a href="#${h}">${mi(k)}${t}</a>`, l = (attr, k, t, u) => `<${attr.startsWith('href') ? 'a' : 'button'} class="ln kl" ${attr}><span class="kd">${mi(k)}</span><span class="sp"><b>${t}</b><small>${u}</small></span></${attr.startsWith('href') ? 'a' : 'button'}>`, sub = members().find(m => m.id === S.trip.sub);
  const prep = s === 'next' ? l('href="#pack"', 'list', '준비물', mem || solo(S.trip) ? '챙긴 것을 눌러 표시하기' : '회원에게 카톡으로 보내기') : '';
  v.innerHTML = `<div class="wide"><div class="c1">${bar()}<h1 class="dt1">전체</h1><a class="find" href="#find">${I('find')}<span>${mem ? '식당, 예약, 연락처 찾기' : '식당, 영수증, 예약 찾기'}</span></a>${past ? '' : calc()}<div class="five" style="--n:${(golf() ? 1 : 0) + (past ? 2 : 4)}">${golf() ? f('score', 'score', '스코어') : ''}${f('pics', 'pics', '사진')}${f('tel', 'tel', '연락처')}${past ? '' : f('talk', 'talk', '번역') + f('ride', 'ride', '교통')}</div>
${s === 'past' && isChief() && !S.trip.priv ? `<section class="chk"><p class="ask1">예약번호와 확인서를 지울까요?</p><p>여행이 끝나 이제 쓸 일이 없습니다. 일정, 사진, 점수, 쓴 돈은 그대로 남습니다.</p><div class="btns"><button class="btn p" data-a="privask">지우기</button><button class="btn" data-a="privkeep">남겨 두기</button></div></section>` : ''}</div>
<div class="c2"><h2 class="sec">${mem ? '더 보기' : '여행 준비와 관리'}</h2>${prep}${mem && S.trip.way === 'homes' ? l('href="#money/settle"', 'won', '정산 결과', '집끼리 주고받을 돈') : ''}${mem ? l('data-a="tpick"', 'old', '다른 여행 보기', '함께 갔던 여행의 일정과 사진') : (solo(S.trip) ? '' : l('href="#ppl"', 'ppl', '회원', sub ? `부관리자 ${esc(sub.name)}` : '회원 화면 보기, 부관리자')) + (!past ? '' : l('href="#notes"', 'memo', '불편한 점 메모', S.notes.length ? `${S.notes.length}개 적어 둠` : '앱을 고칠 때 씁니다')) + (isChief() ? l('data-a="tedit" data-id="' + S.trip.id + '"', 'set', '여행 설정', '나라, 날짜, 돈, 인원') + l('href="#trips"', 'old', '여행 목록', '새 여행, 지난 여행 다시 보기') + l('data-a="sync"', 'phone', '폰·컴퓨터 함께 쓰기', `<span id="syn">${syncLine()}</span>`) + l('data-a="keepm"', 'down', '시트와 파일로 보기', '구글 시트 열기, 통째로 내려받기') : l('data-a="tpick"', 'old', '다른 여행 보기', '함께 갔던 여행의 일정과 사진'))}
${isChief() && !connected() ? '<button class="more" style="margin-top:22px" data-a="reset">체험판 처음으로 되돌리기</button>' : ''}${VER ? `<p class="tip num">버전 ${esc(VER)}</p>` : ''}</div></div>`;
}

// ── 찾기 ──
let q = '', wide = false, others = null, turn = 0;
export async function find(v) {
  v.innerHTML = `${top('찾기')}<label class="find on">${I('find')}<input type="search" data-i="find" value="${esc(q)}" placeholder="예: 한식당, 2300, 예약번호" aria-label="찾을 말" enterkeyhint="search" autocomplete="off"></label>${G.trips.filter(canSee).length > 1 ? `<div class="chips two"><button data-a="fwide" data-v="" aria-pressed="${!wide}">이 여행에서</button><button data-a="fwide" data-v="1" aria-pressed="${wide}">모든 여행에서</button></div>` : ''}<div id="fres" aria-live="polite"></div>`;
  others = null; await results(); if (!q && matchMedia('(pointer:fine)').matches) $('[data-i=find]', v)?.focus();
}
const hit = (t, k, x) => { const [b, s, r] = k === 'item' ? [x.place || x.title, `${day(x.date)} ${x.time} ${x.place ? x.title : ''}`, ''] : k === 'voucher' ? [x.title, x.no ? `예약번호 ${x.no}` : '예약번호 없음', ''] : k === 'spend' ? [x.title || x.cat, [day(x.date), x.place].filter(Boolean).join(' '), M.fm(x.amt, x.cur)] : [x.name, x.phone === '예시' ? '예시 번호' : x.phone, '']; return k === 'contact' ? `<a class="ln" ${telAttr(x.phone)}><span class="sp"><b>${esc(b)}</b><small>${esc(s)}</small></span>${I('tel')}</a>` : `<button class="ln" data-a="fgo" data-t="${t}" data-k="${k}" data-id="${x.id}"><span class="sp"><b>${esc(b)}</b><small>${esc(s)}</small></span>${r ? `<b class="num amt2">${r}</b>` : ''}</button>`; };
async function results() {
  const el = $('#fres'), my = ++turn; if (!el) return; if (!q.trim()) { el.innerHTML = '<p class="blank">일정, 바우처, 연락처' + (isMember() ? '' : ', 쓴 돈') + '에서 찾습니다.</p>'; return; }
  const o = { money: !isMember() }, vis = d => ({ ...d }), here = R.find(q, vis(S), o), K = [['items', 'item', '일정'], ['vouchers', 'voucher', '바우처'], ['spends', 'spend', '쓴 돈'], ['contacts', 'contact', '연락처']], body = (t, r) => K.map(([a, k, n]) => r[a].length ? `<p class="kn">${n} ${r[a].length}개</p>${r[a].slice(0, 20).map(x => hit(t, k, x)).join('')}${r[a].length > 20 ? '<p class="tip">더 있습니다. 낱말을 하나 더 적어 보세요.</p>' : ''}` : '').join('');
  let list = [[S.trip, here]];
  if (wide) { if (!others) { const a = []; for (const t of G.trips.filter(x => x.id !== S.trip.id && canSee(x))) a.push([t, Object.fromEntries(await Promise.all(['items', 'vouchers', 'spends', 'contacts'].map(async k => [k, await readTrip(t.id, k)])))]); others = a; } if (my !== turn) return; list.push(...others.map(([t, d]) => [t, R.find(q, d, o)])); }
  const a = list.filter(x => R.count(x[1])); el.innerHTML = a.map(([t, r]) => `<h2 class="sec">${esc(t.name)}</h2>${body(t.id, r)}`).join('') || `<p class="blank">찾은 것이 없습니다.${wide || G.trips.filter(canSee).length < 2 ? '' : '<br>[모든 여행에서]를 눌러 보세요.'}</p>`;
}

// ── 준비물: 목록은 여행에, 챙긴 표시는 이 폰에만 ──
const packs = () => S.packs.length ? S.packs : R.packList({ golf: golf(), abroad: S.trip.cur !== 'KRW', unit: M.unit(S.trip.cur) }), pkey = () => `pack/${S.trip.id}`, done = () => { try { return new Set(JSON.parse(localStorage.getItem(pkey()) || '[]')); } catch { return new Set(); } };
export function pack(v) {
  const a = packs(), d = done(), ed = !isMember() && !lock();
  v.innerHTML = top('준비물') + `<p class="sub">${a.filter(x => d.has(x.id)).length}개 챙김, 모두 ${a.length}개. 표시는 이 폰에만 남습니다.</p>${ed ? `<button class="btn p" style="margin-top:14px" data-a="packsend">카톡으로 보내기</button>` : ''}` + [...new Set(a.map(x => x.cat))].map(c => `<h2 class="sec">${esc(c)}</h2>${a.filter(x => x.cat === c).map(x => `<div class="ln ct"><label class="ck sp"><input type="checkbox" data-c="packck" data-id="${esc(x.id)}"${d.has(x.id) ? ' checked' : ''}><span>${esc(x.t)}</span></label>${ed ? `<button class="ed" data-a="packout" data-id="${esc(x.id)}" aria-label="${esc(x.t)} 빼기">빼기</button>` : ''}</div>`).join('')}`).join('') + (ed ? `<form class="addl" data-f="pack"><input name="t" placeholder="더 챙길 것" aria-label="더 챙길 것" maxlength="40" required><button class="btn">넣기</button></form>` : '');
}

// ── 회원, 부관리자 ──
const nameBy = id => members().find(m => m.id === id)?.name || '';
export function ppl(v) {
  const c = chiefOf(S.trip), ms = members(), ch = isChief();
  v.innerHTML = top('회원') + `<h2 class="sec">함께 가는 사람 ${ms.length}명</h2>${ms.map(m => `<div class="ln ct"><span class="sp"><b>${esc(m.name)}</b><small>${m.id === c ? '총무' : m.id === S.trip.sub ? '부관리자' : ''}${S.trip.left[m.id] ? `${m.id === c || m.id === S.trip.sub ? ', ' : ''}${T.dnum(S.trip.left[m.id])}일 귀국` : ''}${ch && m.id !== c ? `<span data-dev="${m.id}"${m.id === S.trip.sub || S.trip.left[m.id] ? ' data-pre="1"' : ''}></span>` : ''}</small></span>${ch && m.id !== c ? `<button class="mini" data-a="invite" data-id="${m.id}">초대</button><button class="mini" data-a="asin" data-id="${m.id}">화면 보기</button>` : ''}</div>`).join('')}${ch ? '<p class="tip" style="padding-left:16px">초대 링크는 회원마다 다릅니다. <b>단톡방 말고 1:1 카톡으로</b> 보내 주세요.<br>[화면 보기]는 그 회원이 볼 화면입니다.</p>' : ''}`
    + (ch ? `<h2 class="sec">맡은 사람 <span class="cnt">총무에게만 보임</span></h2>${[['chief', '총무', nameBy(c), '여행 설정과 지우기까지 모두'], ['subset', '부관리자', nameBy(S.trip.sub) || '없음', '총무가 바로 못 할 때 대신 적고 고침']].map(([a, t, n, u]) => `<div class="ln ct"><span class="sp"><b>${t}: ${esc(n)}</b><small>${u}</small></span><button class="mini" data-a="rolepick" data-k="${a}">${n === '없음' ? '정하기' : '바꾸기'}</button></div>`).join('')}` : '');
  if (ch) lookDevs();
}
// 회원 화면을 보는 동안 맨 위에 늘 보이는 줄
export const asBar = () => { const m = viewing() && members().find(x => x.id === viewing()); return m ? `<span class="sp"><b>${esc(m.name)}</b> ${isMember() ? '회원' : '부관리자'} 화면</span><button data-a="asout">총무로 돌아가기</button>` : ''; };

// ── 불편한 점 메모 ──
export function notes(v) {
  const a = [...S.notes].sort((x, y) => y.at - x.at);
  v.innerHTML = top('불편한 점 메모') + `<button class="btn p" style="margin-top:14px" data-a="note">${I('plus')}메모 적기</button>` + (a.length ? `<h2 class="sec">적어 둔 것 ${a.length}개</h2>${a.map(n => `<button class="ln nt" data-a="note" data-id="${n.id}"><span class="sp"><b>${esc(n.text)}</b><small>${day(T.dayOf(n.at, S.trip.tz))} ${T.clockOf(n.at, S.trip.tz)}${n.scr ? `, ${esc(n.scr)} 화면` : ''}</small></span>${n.pic ? `<img class="nth" data-ph="${n.id}" alt="붙인 화면 사진">` : ''}</button>`).join('')}<button class="btn" style="margin-top:16px" data-a="notesend">모두 복사하거나 보내기</button>` : '<p class="blank">쓰다가 불편한 것이 있으면 그때 바로 적어 두세요.</p>');
  fill(v);
}
let npic = null;
const SCR = { plan: '일정', sos: '급할 때', voucher: '바우처', money: '경비', cam: '영수증 찍기', all: '전체', find: '찾기', pack: '준비물', ppl: '회원', score: '스코어', pics: '사진', tel: '연락처', talk: '번역', ride: '교통', mail: '예약 메일', trips: '여행 목록', trip: '여행 설정' };
const nform = id => { const n = S.notes.find(x => x.id === id); npic = null; sheet(`<h3>불편한 점 ${n ? '고치기' : '메모'}</h3><form data-f="note" data-id="${id || ''}"><label class="f">무엇이 불편했나요?<textarea name="t" rows="4" required maxlength="500" placeholder="예: 글씨가 작아서 안 보임">${esc(n?.text)}</textarea></label><label class="btn" style="margin-top:12px">${I('pic')}<span id="npt">${n?.pic ? '화면 사진 바꾸기' : '화면 사진 붙이기'}</span><input type="file" accept="image/*" class="hid" data-c="npic"></label><button class="btn p" style="margin-top:18px">저장</button></form>${n ? `<button class="btn r" data-a="notedel" data-id="${id}">메모 지우기</button>` : S.notes.length && !location.hash.startsWith('#notes') ? `<button class="btn" data-a="notelist">적어 둔 메모 ${S.notes.length}개 보기</button>` : ''}`); };

// ── 여행 통째로 내려받기: 어디서나 열리는 HTML 하나. 맨 끝에 되살릴 수 있는 자료도 넣는다 ──
const url64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
export async function book() {
  const tr = S.trip, ms = members(), nm = id => ms.find(m => m.id === id)?.name || { pub: '공금', bank: '회비 통장', card: '카드' }[id] || '', out = [], h = (...a) => out.push(...a), tb = rows => h('<table>', ...rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`), '</table>'), im = async (b, t) => { if (b) h(`<figure><img src="${typeof b === 'string' ? b : await url64(b)}"><figcaption>${esc(t)}</figcaption></figure>`); };
  h(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tr.name)}</title><style>body{font:17px/1.5 "Malgun Gothic",sans-serif;max-width:900px;margin:auto;padding:20px;color:#241b33}h2{background:#f4f0f9;color:#58308f;padding:10px 16px;border-radius:12px;margin-top:36px}table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #e8e4ee;padding:7px 8px 7px 0;vertical-align:top}figure{display:inline-block;margin:8px 8px 8px 0;width:min(100%,280px);vertical-align:top}img{width:100%}figcaption{color:#665d75;font-size:15px}</style><h1>${esc(tr.name)}</h1><p>${tr.from} ~ ${tr.to}, ${esc([tr.country, tr.city].filter(Boolean).join(' '))}, ${esc(ms.map(m => m.name).join(', '))}</p>`);
  h('<h2>일정</h2>'); tb([...S.items].sort((a, b) => a.date === b.date ? T.sortMin(a.time) - T.sortMin(b.time) : a.date < b.date ? -1 : 1).map(i => [day(i.date), i.time, i.title, i.place, i.memo]));
  if (S.scores.length) { h('<h2>스코어</h2>'); tb(R.rounds(S.items, S.scores).flatMap(r => S.scores.filter(s => s.item === r.id).map(s => [day(r.date), r.place, nm(s.who), s.out ? `전반 ${s.out}` : '', s.inn ? `후반 ${s.inn}` : '', R.totalOf(s) || '']))); }
  if (S.spends.length) { h('<h2>쓴 돈</h2>'); tb(M.byDate(S.spends).flatMap(x => x[1]).reverse().map(s => [day(s.date), s.title || s.cat, s.place || '', M.fm(s.amt, s.cur), nm(s.payer)])); h('<h2>회비와 환전</h2>'); tb(S.moves.filter(m => m.kind !== 'fin').map(m => [day(m.date), { fee: '회비', ex: '환전', in: m.memo || '그 밖에 들어온 돈', pay: '돌려준 돈' }[m.kind], m.who ? nm(m.who) : '', m.krw ? M.fm(m.krw, 'KRW') : '', m.amt ? M.fm(m.amt, tr.cur) : ''])); }
  if (S.vouchers.length) { h('<h2>바우처</h2>'); tb(S.vouchers.map(v => [v.title, v.no, v.paid || '', v.onsite || ''])); for (const v of S.vouchers) for (const f of v.files || []) if (f.text) h(`<p><b>${esc(v.title)} ${esc(f.name)}</b></p><pre style="white-space:pre-wrap;font:inherit">${esc(f.text)}</pre>`); else if (f.fake) await im(await fakeDoc(v, f.who && nm(f.who)), `${v.title} ${f.name}`); else for (let i = 0; i < f.pages; i++) await im(await doc(f.id, i), `${v.title} ${f.name} ${i + 1}쪽`); }
  if (S.contacts.length) { h('<h2>연락처</h2>'); tb(S.contacts.map(c => [c.name, c.phone, c.note || ''])); }
  if (S.pics.length) { h('<h2>사진</h2>'); for (const p of [...S.pics].sort((a, b) => a.date + a.time < b.date + b.time ? -1 : 1)) await im(p.fake !== undefined ? fakePhoto(p.fake) : await photo(p.id), `${day(p.date)} ${nm(p.by)}`); }
  const rc = S.spends.filter(s => s.rcp); if (rc.length) { h('<h2>영수증</h2>'); for (const s of rc) await im(await pic(s.rcp), `${day(s.date)} ${s.title || s.cat} ${M.fm(s.amt, s.cur)}`); }
  if (S.notes.length) { h('<h2>불편한 점</h2>'); tb(S.notes.map(n => [n.text])); }
  h(`<script type="application/json" id="trip-data">${JSON.stringify({ v: 1, trip: tr, people: G.people.filter(p => tr.members.some(m => m.id === p.id)), ...Object.fromEntries(PER_TRIP.map(k => [k, S[k]])) }).replace(/</g, '\\u003c')}</script></html>`);
  return new Blob(out, { type: 'text/html' });
}

// 정리표를 저절로 맞추기. 배포한 앱에서만(미리보기는 진짜 표를 고치지 않는다). 서버와 다 맞춘 뒤에만, 총무로 볼 때만, 적은 것이 있는 여행만
const bkey = id => 'book:' + id, stamp = () => { const t = T.now(), d = T.dayOf(t, 'Asia/Seoul'); return `${T.mnum(d)}월 ${T.dnum(d)}일 ${T.clockOf(t, 'Asia/Seoul')}`; };
export const autobook = maker({ ready: () => !!VER && !document.hidden && connected() && isChief() && info.state === 'ok' && !info.left && !info.big && Date.now() - info.at < 90000 && !!S.trip && S.items.length + S.spends.length > 0 && sellReady(), id: () => S.trip.id, tabs: w => tables(S.trip, G.people, S, w, sellR()), stamp, send: (id, tabs) => api({ a: 'book', t: id, tabs }, 120000), get: id => { try { return localStorage.getItem(bkey(id)); } catch { return null; } }, put: (id, v) => { try { localStorage.setItem(bkey(id), v); } catch {} }, clock: () => Date.now() });

// 정리표: 드라이브의 여행 폴더에 만드는 구글 시트. 만든 것이 있으면 여는 단추가 먼저다
function tblView(x, fresh) {
  const d = x?.at && T.dayOf(x.at, 'Asia/Seoul'), has = x?.url && /^https:\/\/docs\.google\.com\//.test(x.url);
  sheet(`<div id="tbl"><h3>${fresh ? '정리표를 맞췄습니다' : '정리표'}</h3><p>일정, 지출, ${(S.trip.way || 'club') === 'club' ? '회비, 정산, ' : S.trip.way === 'homes' ? '정산, ' : ''}${S.scores.length ? '점수, ' : ''}회원을 구글 시트에 탭으로 나눠 담습니다. 드라이브의 이 여행 폴더에 있고, 총무님만 볼 수 있습니다.</p>${has ? `<p class="sub num">${T.mnum(d)}월 ${T.dnum(d)}일 ${T.clockOf(x.at, 'Asia/Seoul')}에 맞춘 표입니다.</p><div class="stack"><a class="btn p" target="_blank" rel="noopener" href="${esc(x.url)}">구글 시트로 열기</a><button type="button" class="btn" data-a="tblurl" data-u="${esc(x.url)}">시트 주소 복사</button>${fresh ? '' : '<button class="btn" data-a="tblok">지금 바로 맞추기</button>'}</div>` : '<button class="btn p" style="margin-top:16px" data-a="tblok">정리표 만들기</button>'}<p class="tip">앱에서 고치면 1분쯤 뒤 표도 저절로 바뀝니다. 표에 직접 고친 것은 지워지니, 따로 적을 것은 시트에 새 탭을 만들어 적어 주세요.</p></div>`);
}

export const acts = {
  fxh: fxFlow, fxsw: (b, r) => { const o = fxOut().replace(/[^\d.,]/g, ''); fx.back = !fx.back; if (o) fx.v = o; r(1); }, fwide: (b, r) => { wide = !!b.dataset.v; r(1); },
  packsend: () => send(`${S.trip.name} 준비물\n${[...new Set(packs().map(x => x.cat))].map(c => `\n[${c}]\n${packs().filter(x => x.cat === c).map(x => '- ' + x.t).join('\n')}`).join('\n')}`), packout: (b, r) => { const a = packs(); store(['packs'], () => { S.packs = a.filter(x => x.id !== b.dataset.id); }, '뺐습니다', r); },
  asin: async b => { setAs(b.dataset.id); await openTrip(S.trip.id); go('#plan'); toast(isMember() ? '회원이 보는 화면입니다' : '부관리자가 보는 화면입니다'); }, asout: async () => { setAs(''); await openTrip(S.trip.id); if (location.hash === '#ppl') dispatchEvent(new Event('hashchange')); else go('#ppl'); },
  rolepick: b => { const k = b.dataset.k, c = chiefOf(S.trip), now = k === 'chief' ? c : S.trip.sub || ''; sheet(`<h3>${k === 'chief' ? '총무는 누구인가요?' : '부관리자는 누구로 할까요?'}</h3>` + [...(k === 'chief' ? [] : [['', '없음']]), ...members().filter(m => k === 'chief' || m.id !== c).map(m => [m.id, m.name])].map(([id, n]) => `<button class="li" data-a="${k}" data-id="${id}"${id === now ? ' aria-current="true"' : ''}><b class="sp">${esc(n)}</b>${id === now ? I('ok') : ''}</button>`).join('')); },
  subset: async (b, r) => { if (isChief() && await setTrip({ sub: b.dataset.id })) { closeSheet(); r(1); toast(b.dataset.id ? `${members().find(m => m.id === b.dataset.id).name} 님을 부관리자로 정했습니다` : '부관리자를 없앴습니다'); } }, chief: async (b, r) => { if (isChief() && await setTrip({ chief: b.dataset.id, ...(S.trip.sub === b.dataset.id ? { sub: '' } : {}) })) { closeSheet(); r(1); toast('총무를 바꿨습니다'); } },
  notelist: () => go('#notes'), note: b => nform(b.dataset.id), notedel: (b, r) => store(['notes'], () => { S.notes = S.notes.filter(n => n.id !== b.dataset.id); }, '메모를 지웠습니다', r), notesend: () => send(`불편한 점 (${S.trip.name})\n` + S.notes.map((n, i) => `${i + 1}. ${n.scr ? `[${n.scr}] ` : ''}${n.text}`).join('\n')),
  tbl: async () => {
    if (!connected()) return void sheet('<h3>정리표</h3><p>일정, 지출, 정산을 구글 시트에 표로 정리합니다.</p><p class="tip">[전체] › [폰·컴퓨터 함께 쓰기]로 먼저 연결해야 만들 수 있습니다.</p>');
    tblView(null); const id = S.trip.id; try { const x = await api({ a: 'book', t: id }, 30000); if ($('#tbl') && S.trip.id === id && !$('#tbl .spin')) tblView(x); } catch (e) { console.warn('정리표', e.message); }
  },
  tblurl: async b => { try { await navigator.clipboard.writeText(b.dataset.u); toast('복사했습니다. 크롬 주소 칸에 붙여 넣으세요.'); } catch { toast('복사하지 못했습니다'); } },
  tblok: async b => {
    b.disabled = true; b.innerHTML = '<span class="spin"></span>맞추는 중입니다'; const id = S.trip.id;
    try { const x = await autobook.make(); if ($('#tbl') && S.trip.id === id) tblView(x, true); else toast('정리표를 만들었습니다. [전체] › [시트와 파일로 보기]에서 열 수 있습니다.'); }
    catch (e) { console.error(e); if (b.isConnected) { b.disabled = false; b.textContent = '다시 맞추기'; } toast(e.code === 'none' ? '이 여행이 아직 서버에 올라가지 않았습니다. 잠시 뒤 다시 눌러 주세요.' : e.code === 'busy' ? '서버가 바쁩니다. 잠시 뒤 다시 눌러 주세요.' : '정리표를 만들지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.'); }
  },
  keepm: () => sheet(`<h3>시트와 파일로 보기</h3>${[['tbl', 'list', '구글 시트', '표는 저절로 정리됩니다. 볼 때만 여세요'], ['saveall', 'down', '여행 통째로 내려받기', '파일 하나에 모두 담기']].map(x => `<button class="ln kl" data-a="${x[0]}"><span class="kd">${mi(x[1])}</span><span class="sp"><b>${x[2]}</b><small>${x[3]}</small></span></button>`).join('')}`),
  saveall: () => sheet(`<h3>여행 통째로 내려받기</h3><p>일정, 바우처, 쓴 돈, 점수, 사진을 파일 하나에 담습니다. 컴퓨터나 폰에서 누르면 열립니다.</p><p class="warn">예약번호와 확인서도 들어 있으니 아무에게나 보내지 마세요.</p><button class="btn p" style="margin-top:14px" data-a="saveok">내려받기</button>`),
  saveok: async b => { b.disabled = true; b.textContent = '담는 중입니다'; try { const u = URL.createObjectURL(await book()); Object.assign(document.createElement('a'), { href: u, download: `${S.trip.name.replace(/[\\/:*?"<>|]/g, '')}_${S.trip.from}.html` }).click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); closeSheet(); toast('내려받았습니다. 폰의 내려받은 파일에 있습니다.'); } catch (e) { console.error(e); toast('담지 못했습니다. 다시 눌러 주세요.'); b.disabled = false; b.textContent = '내려받기'; } },
  privkeep: async (b, r) => { if (await setTrip({ priv: 'kept' })) { r(1); toast('남겨 두었습니다'); } }, privask: () => sheet('<h3>정말 지울까요?</h3><p>예약번호, 확인서 파일, 예약처 메모를 지웁니다. <b>되돌릴 수 없습니다.</b></p><p class="tip">남겨 두고 싶으면 먼저 [여행 통째로 내려받기]를 하세요.</p><button class="btn r" style="margin-top:12px" data-a="privok">예약번호와 확인서 지우기</button>'),
  privok: async (b, r) => { if (!isChief()) return; const x = R.scrub(S.trip, S.vouchers); try { await saveTrip(x.trip, G.people, { ...Object.fromEntries(PER_TRIP.map(k => [k, S[k]])), vouchers: x.vouchers, mails: [] }); await openTrip(S.trip.id); const { sweep } = await import('./store.js'); await sweep(); closeSheet(); r(1); toast('예약번호와 확인서를 지웠습니다'); } catch (e) { console.error(e); toast('지우지 못했습니다. 다시 눌러 주세요.'); } }
};
export const forms = {
  pack: (f, r) => { const t = f.t.value.trim(); if (!t) return; const a = packs(); store(['packs'], () => { S.packs = [...a, { id: uid(), cat: '더 챙길 것', t }]; }, '넣었습니다', r); },
  note: async (f, r) => { const t = f.t.value.trim(), id = f.dataset.id || 'n' + uid(), b = npic; if (!t) return; if (b) try { await addPhoto(id, await shrink(b, 1800, .85)); } catch (e) { console.error(e); return void toast('사진을 열지 못했습니다'); } await store(['notes'], () => { const n = S.notes.find(x => x.id === id); if (n) Object.assign(n, { text: t, pic: n.pic || !!b }); else S.notes.push({ id, at: T.now(), scr: SCR[location.hash.slice(1).split('/')[0] || 'plan'] || '', text: t, pic: !!b, by: meId() }); }, '적어 두었습니다', r); }
};
export const changes = { packck: (el, r) => { const d = done(); el.checked ? d.add(el.dataset.id) : d.delete(el.dataset.id); try { localStorage.setItem(pkey(), JSON.stringify([...d])); } catch {} r(1); }, npic: el => { npic = el.files[0] || null; if (npic) $('#npt').textContent = '사진을 붙였습니다'; } };
export const inputs = { fx: el => { fx.v = el.value; $('.fx output').textContent = fxOut(); }, find: el => { q = el.value; results(); } };
