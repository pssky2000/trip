// 일정 화면
import { S, changeItems, undoItems, uid } from './store.js';
import * as T from './time.js';
import * as P from './plan.js';
import { status, locked } from './data.js';
import { isMember, isChief } from './me.js';
import { bar, dayBar } from './v-trips.js';
import * as N from './near.js';
import { needSpot, askText } from './where.js';
import { spentAt } from './v-money.js';
import * as K from './v-kmap.js';
import { hero, fillHero, hgo, gidOf } from './v-place.js';
import { api, connected } from './sync.js';
import { memoHtml, memoText } from './memo.js';
import { I, esc, $, sheet, closeSheet, sheetOpen, toast, telAttr, out, send, mi } from './ui.js';
let day = null, mode = 'list', showPast = false;
const find = id => S.items.find(i => i.id === id);
const today = () => T.dayOf(T.now(), S.trip.tz);
const lock = () => isMember() || locked(S.trip, T.now());
export const pickDay = d => { of = S.trip.id; day = d; showPast = false; spot = 0; };
let of = ''; // 보고 있던 여행. 여행이 바뀌면 날짜를 새로 고른다

function days() { const a = []; for (let d = S.trip.from; d <= S.trip.to; d = T.addDay(d, 1)) a.push(d); return a; }
export const title = i => ['move', 'flight', 'hotel', 'rest'].includes(i.type) || !i.place ? i.title : i.place;
const under = i => title(i) === i.title ? i.place : i.title;
let nums = {}, spot = 0; // 일정 → 지도에 들르는 순서, 지도에서 크게 보는 곳(0이면 전체 길)
const canSpot = st => navigator.onLine && (!st.every(kr) || K.ready());
const num = i => { const n = nums[i.id]; return n ? `<span class="mk${n === spot ? ' on' : ''}">${n}</span>` : ''; };
const numb = i => { const n = nums[i.id]; return !n ? '' : nums.go ? `<button class="mkb" data-a="spot" data-n="${n}" aria-pressed="${n === spot}" aria-label="${n}번 ${esc(i.place || i.title)}, 지도에서 보기">${num(i)}</button>` : `<span class="mkb">${num(i)}</span>`; };
const row = (i, past) => `<div class="lnr${i.id === shown ? ' nxt' : ''}"><button class="ln${past ? ' past' : ''}" data-a="item" data-id="${i.id}"><span class="tm num">${esc(i.time || '미정')}</span><span class="sp"><b>${esc(title(i))}</b><small>${esc(under(i))}</small></span></button>${past ? '' : numb(i)}</div>`;

// 카드는 장소를 가장 크게, 그 위에 할 일과 시각. 남은 시간은 오른쪽 위에 작게(오늘과 내일만)
const leftTxt = i => { const l = P.at(i, S.trip) - T.now(), d = i.date === today() ? '' : i.date === T.addDay(today(), 1) ? '내일' : `${T.mnum(i.date)}월 ${T.dnum(i.date)}일`; return d || (l <= 0 ? '지금 시작' : T.span(l) + ' 남음'); };
let shown = null;
// 1분마다: 같은 일정이면 남은 시간 글자만 바꾼다. 다음 일정으로 넘어갔으면 false
export function tick() {
  const nx = day === today() ? P.nextItem(S.items, S.trip, T.now()) : null;
  if ((nx?.id || null) !== shown) return false;
  if (nx) { const b = $('.t1 .lft'); if (b) b.textContent = leftTxt(nx); }
  return true;
}
const kr = i => P.inKorea(i, S.trip);
// 카드 전체가 단추 하나: 누르면 바우처·길찾기·전화·시각 옮기기가 있는 자세히 창
function ticket(i, live) {
  const left = live ? leftTxt(i) : day === T.addDay(today(), 1) ? '내일' : '', has = [i.v && '바우처', i.place && '길찾기', i.phone && '전화'].filter(Boolean).join(', ');
  return `<button class="tick tk" data-a="item" data-id="${i.id}"><span class="t1"><span class="row"><span class="k sp">${esc(i.title)} <b class="whn num">${esc(i.time || '시각 미정')}</b></span>${left ? `<span class="lft num">${esc(left)}</span>` : ''}</span><span class="big plc">${esc(i.place || (isMember() ? i.title : '장소를 정해 주세요'))}</span></span><span class="t2 more2"><span class="sp">${esc(memoText(i.memo) || has)}</span><b>자세히</b>${I('r')}</span></button>`;
}

export function render(v) {
  if (of !== S.trip.id) { of = S.trip.id; day = null; showPast = false; }
  const td = today(), ds = days(), old = status(S.trip, T.now()) === 'past', L = lock();
  if (!day || !ds.includes(day)) day = ds.includes(td) ? td : ds[0];
  const list = P.dayItems(S.items, day), isT = day === td, t = T.now();
  const nx = isT ? P.nextItem(S.items, S.trip, t) : null;
  shown = nx?.id || null;
  const hero = nx || (day > td ? list.find(i => i.type === 'golf') || list.find(i => i.type !== 'rest') : null);
  const past = isT ? list.filter(i => i !== nx && P.at(i, S.trip) !== null && P.at(i, S.trip) <= t) : [];
  const rest = list.filter(i => !past.includes(i)); // 카드에 나온 일정도 목록에 그대로 둔다(빠지면 없어진 것처럼 보인다)
  const todo = rest; // 지도: 남은 곳만, 다 끝났으면 하루 전체
  const wide = matchMedia('(min-width:640px)').matches, mp = mode === 'map' || wide;
  const onMap = P.stops(todo).length ? todo : list, sts = P.stops(onMap); nums = {}; if (sts.length > 1) sts.forEach((s, n) => s.ids.forEach(id => { nums[id] = n + 1; })); nums.go = canSpot(sts); if (spot > sts.length || !nums.go || sts.length < 2) spot = 0;
  const ls = (past.length ? `<button class="more" data-a="past">지난 일정 ${past.length}개 ${showPast ? '접기' : '보기'}</button>${showPast ? past.map(i => row(i, 1)).join('') : ''}` : '') + (rest.map(i => row(i)).join('') || (list.length ? '<p class="blank">오늘 남은 일정이 없습니다.</p>' : '<p class="blank">아직 일정이 없습니다.</p>')) + (L ? '' : `<div class="todo2"><button data-a="new">${mi('pin')}<span class="sp"><b>일정 넣기</b><small>갈 곳이나 할 일을 더합니다</small></span>${I('r')}</button>${list.length ? `<button data-a="daysend">${mi('send')}<span class="sp"><b>${isT ? '오늘' : T.dnum(day) + '일'} 일정 카톡 보내기</b><small>하루 일정을 글로 보냅니다</small></span>${I('r')}</button>` : ''}</div>`);
  v.innerHTML = `<div class="wide"><div class="c1${wide ? ' mapc' : ''}">${bar()}<h1 class="hid">${T.mnum(day)}월 ${T.dnum(day)}일 일정</h1>
${dayBar(ds, day, td, 'day')}<a class="allp${old ? ' up' : ''}" href="#week">전체 일정표${I('r')}</a>
${old ? `<div class="oldb"><span class="sp">${L ? '지난 여행이라 보기만 됩니다.' : '지난 여행을 고치는 중입니다.'}</span>${isChief() ? `<button data-a="${L ? 'unlock' : 'relock'}">${L ? '잠금 풀기' : '잠그기'}</button>` : ''}</div>` : ''}${wide ? `<h2 class="sec">${!isT ? '이날 들르는 곳' : P.stops(todo).length ? '오늘 남은 곳' : '오늘 들른 곳'}</h2>${mapHtml(onMap, wide)}</div><div class="c2">` : ''}${hero ? ticket(hero, !!nx) : ''}${wide ? '' : '</div><div class="c2">'}<div class="hd"><h2>${day < td && !old ? '지난 일정' : !isT ? '이날 일정' : '오늘 일정'}</h2><div class="seg"><button data-a="mode" data-m="list" aria-pressed="${mode === 'list'}">목록</button><button data-a="mode" data-m="map" aria-pressed="${mode === 'map'}">지도</button></div></div>
${mp && !wide ? mapHtml(onMap, wide) : ''}${ls}</div></div>`; // 펼친 화면은 왼쪽이 날짜와 지도, 오른쪽(오른손)이 카드와 목록
  if (mp) { const st = sts; if (st.length && st.every(kr)) { const again = () => { if (v.isConnected && location.hash.startsWith('#plan') || !location.hash) render(v); }; if (K.ready()) K.draw(st, again, spot); K.ask(again); } }
  $('.days [aria-pressed=true]', v)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const stopRows = (st, none, wide) => `${wide ? `<div class="lg">${st.map((s, n) => `<button class="ln" data-a="item" data-id="${s.ids[0]}"><span class="mk">${n + 1}</span><b class="sp">${esc(s.name)}</b><span class="fix num">${esc(s.time)}</span></button>`).join('')}</div>` : ''}${none ? `<p class="tip">위치를 모르는 ${none}곳은 지도에 나오지 않습니다.</p>` : ''}`;
const pill = st => spot ? `<div class="pill"><b>${spot}. ${esc(st[spot - 1].name)}</b><button data-a="spot" data-n="0">전체 길 보기</button></div>` : '';
function mapHtml(list, wide) {
  const st = P.stops(list).map(s => ({ ...s, gid: s.gid || gidOf(find(s.ids[0])) })), none = new Set(list.filter(i => i.place && !i.lat).map(i => i.place)).size;
  if (!st.length) return `<p class="tip">위치를 아는 일정이 없어 지도는 없습니다.${!lock() && list.some(needSpot) ? ' 일정을 누르고 [지도에서 위치 찾기]를 눌러 주세요.' : ''}</p>`;
  // 네이버지도는 열쇠 없이 앱 안에 끼워 넣을 수 없어 단추로 연다
  if (st.every(kr)) { const u = P.naverRoute(st), m = K.ready(); return `${m ? '<div class="map" id="kmap"><p class="sub">지도를 여는 중입니다</p></div>' + pill(st) : ''}${u ? `<a class="btn${m ? '' : ' p'}" style="margin:10px 0" ${out(u)}>${st.length > 1 ? '네이버지도에서 동선 보기' : '네이버지도에서 보기'}</a>` : ''}${stopRows(st, none, wide)}`; }
  if (!navigator.onLine) return '<div class="map"><p class="sub">인터넷이 연결되지 않아 지도를 볼 수 없습니다.</p></div>';
  return `<div class="map"><iframe src="${esc(P.embedUrl(spot ? [st[spot - 1]] : st))}" title="구글 지도, 이날 들르는 곳" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>${pill(st)}
<a class="btn" style="margin:10px 0" ${out(P.routeUrl(list, gidOf))}>구글 지도 앱에서 보기</a>
${stopRows(st, none, wide)}`;
}

function detail(id) {
  const i = find(id), L = lock();
  sheet(`${hero(i)}<h3>${esc(title(i))}</h3><dl><dt>시각</dt><dd class="num">${T.dnum(i.date)}일 ${esc(i.time || '미정')}${i.end ? '부터 ' + esc(i.end) : ''}</dd>${under(i) ? `<dt>${title(i) === i.title ? '장소' : '할 일'}</dt><dd>${esc(under(i))}</dd>` : ''}${i.memo ? `<dt class="mt">메모</dt><dd class="mm">${memoHtml(i.memo)}</dd>` : ''}</dl>
<div class="btns ${i.v || i.phone ? (i.v && i.phone ? 'three' : '') : ''}">${i.v ? `<button class="btn" data-a="vgo" data-id="${i.v}">${I('tic')}바우처</button>` : ''}${i.place ? `<a class="btn" ${out(P.dirUrl(i, S.trip))}>${I('way')}길찾기</a>` : ''}${i.phone ? `<a class="btn" ${telAttr(i.phone)}>${I('tel')}전화</a>` : ''}${!L && !i.v && !i.phone ? `<button class="btn" data-a="swap" data-id="${id}">${I('swap')}장소 ${i.place ? '바꾸기' : '정하기'}</button>` : ''}</div>${i.place ? `<a class="btn" style="margin-top:10px" ${out(P.placeUrl(i, S.trip, gidOf))}>${I('pin')}${P.mapName(kr(i))}에서 보기</a>` : ''}${!L && needSpot(i) ? `<button class="btn" style="margin-top:10px" data-a="wfind" data-id="${id}">${I('pin')}지도에서 위치 찾기</button>` : ''}${spentAt(i)}
${L || i.fixed || T.mins(i.time) === null ? '' : `<p class="f">시각 옮기기</p><div class="chips g2">${[[-30, '30분 당기기'], [10, '10분 늦추기'], [30, '30분 늦추기'], [60, '1시간 늦추기']].map(([n, t]) => `<button data-a="late" data-id="${id}" data-n="${n}">${t}</button>`).join('')}</div>`}
${L ? '' : `<div class="btns" style="margin-top:18px">${i.v || i.phone ? `<button class="btn" data-a="swap" data-id="${id}">${I('swap')}장소 바꾸기</button>` : ''}<button class="btn"${i.v || i.phone ? '' : ' style="grid-column:1/-1"'} data-a="edit" data-id="${id}">${I('pen')}고치기</button></div><button class="btn r" data-a="del" data-id="${id}">일정 지우기</button>`}`);
  fillHero();
}
function late(id, n) {
  const p = P.shiftPlan(S.items, id, n);
  sheet(`<h3>${Math.abs(n) === 60 ? '1시간' : Math.abs(n) + '분'} ${n > 0 ? '미루기' : '당기기'}</h3>${p.tight ? `<p class="warn">${esc(p.stop.title)} ${esc(p.stop.time)}${p.gap > 0 ? `까지 ${p.gap}분밖에 남지 않습니다.` : '에 늦습니다.'}</p>` : ''}<dl>${p.move.map(m => `<dt>${esc(m.title)}</dt><dd class="num">${m.from}에서 ${m.to}</dd>`).join('')}</dl>${p.stop ? `<p class="tip">${esc(p.stop.title)} ${esc(p.stop.time)}부터는 그대로 둡니다.</p>` : ''}
<div class="btns" style="margin-top:16px">${p.move.length > 1 ? `<button class="btn" data-a="doLate" data-id="${id}" data-n="${n}" data-one="1">이것만</button><button class="btn p" data-a="doLate" data-id="${id}" data-n="${n}">모두 ${n > 0 ? '미루기' : '당기기'}</button>` : `<button class="btn p" style="grid-column:1/-1" data-a="doLate" data-id="${id}" data-n="${n}">${n > 0 ? '미루기' : '당기기'}</button>`}</div>`);
}
function swap(id) {
  const i = find(id), nm = N.nameOf(i.type), seen = new Set([i.place]), mine = S.items.filter(x => x.type === i.type && x.place && !seen.has(x.place) && seen.add(x.place));
  sheet(`<h3>${i.place ? '장소 바꾸기' : '장소 정하기'}</h3><p class="sub">${esc(i.time)} ${esc(title(i))}</p>
<button class="btn p" style="margin-top:14px" data-a="near" data-id="${id}">${I('pin')}근처 ${nm} 찾기</button>
${mine.length ? `<p class="f">이번 여행에 있는 곳</p><div class="chips">${mine.map(x => `<button data-a="swapTo" data-id="${id}" data-from="${x.id}">${esc(x.place)}</button>`).join('')}</div>` : ''}
<form data-f="swap" data-id="${id}"><label class="f">직접 적기<textarea name="t" rows="2" placeholder="이름이나 지도 링크" required></textarea></label><button class="btn" style="margin-top:14px">적은 장소로 ${i.place ? '바꾸기' : '정하기'}</button></form>`);
}
// 근처 찾기. 찾을 때마다 구글에 묻는 횟수가 정해져 있어, 단추를 누를 때만 찾고 10분 동안은 찾은 것을 다시 쓴다
let nr = null; const kept = new Map();
const WHY = { off: '앱을 서버에 연결해야 찾을 수 있습니다. [전체]의 [폰·컴퓨터 함께 쓰기]에서 연결해 주세요.', nokey: '장소 찾기 열쇠가 아직 없습니다. 구글 시트의 [여행 앱] 메뉴에서 [장소 찾기 열쇠 넣기]를 눌러 주세요.', badkey: '장소 찾기 열쇠가 맞지 않습니다. 구글 시트에서 다시 넣어 주세요.', limit: '오늘 찾을 수 있는 횟수를 다 썼습니다. 돈이 나가지 않게 하루 25번에서 멈춥니다.', limitm: '이번 달에 찾을 수 있는 횟수를 다 썼습니다. 돈이 나가지 않게 한 달 600번에서 멈춥니다.', net: '인터넷이 연결되지 않아 찾지 못했습니다.', noloc: '지금 계신 곳을 알 수 없습니다. 폰의 위치가 켜져 있는지 확인해 주세요.', busyai: '구글이 답하지 않습니다. 잠시 뒤 다시 찾아 주세요.' };
function near(id) {
  const i = find(id), bs = N.bases(P.dayItems(S.items, i.date), i, x => x.place || title(x));
  nr = { id, sub: '', bs, base: bs[0] || null, me: !bs.length, more: false, r: null, n: 0 }; look();
}
const here = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, name: '' }), () => no({ code: 'noloc' }), { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }) : no({ code: 'noloc' }));
async function look() {
  const w = nr, n = ++w.n, i = find(w.id), kind = N.kindOf(i.type), live = () => nr === w && w.n === n && sheetOpen() && $('#near'); w.r = null; w.err = ''; w.more = false; nearSheet();
  try {
    if (!connected()) throw { code: 'off' };
    const b = w.me ? await here() : w.base; if (!live()) return; w.at = b;
    const key = [kind, w.sub, b.lat.toFixed(3), b.lng.toFixed(3)].join(), old = kept.get(key); let list = old && Date.now() - old.t < 6e5 ? old.list : null;
    if (!list) { list = (await api({ a: 'near', kind, sub: w.sub, lat: b.lat, lng: b.lng }, 20000)).list; kept.set(key, { t: Date.now(), list }); }
    const at = P.at(i, S.trip); w.when = at !== null && at > T.now() ? at : i.date === today() || at === null ? T.now() : at;
    w.r = N.rank(list.filter(p => p.name !== i.place), b, w.when, T.now(), P.tzOf(i, S.trip), kind);
  } catch (e) { console.warn('근처 찾기', e.code, e.message, e.why || ''); w.err = WHY[e.code === 'auth' ? 'off' : e.name === 'TimeoutError' || e.code === 'busy' ? 'busyai' : e.code || 'net'] || '찾지 못했습니다. 잠시 뒤 다시 찾아 주세요.'; }
  if (live()) nearSheet();
}
const inn = () => find(nr.id).type === 'hotel';
const spotRow = p => `<button class="ln" data-a="npick" data-p="${esc(p.id)}"><span class="sp"><b>${esc(p.name)}</b><small>${[p.what, p.r ? `별점 ${p.r.toFixed(1)}` : ''].filter(Boolean).map(esc).join(', ')}</small>${inn() ? '' : `<small class="${p.o?.on ? 'opn' : ''}">${esc(N.openTxt(p.o))}</small>`}</span><span class="fix num">${N.far(p.km)}</span></button>`;
function nearSheet() {
  const w = nr, i = find(w.id), nm = N.nameOf(i.type), r = w.r, b = w.at || w.base, tz = P.tzOf(i, S.trip);
  sheet(`<h3 id="near">근처 ${nm}</h3><p class="sub">${r && !inn() ? `${T.clockOf(w.when, tz)}에 문 여는 곳부터` : `${esc(i.time)} ${esc(title(i))}`}</p>
${w.bs.length ? `<p class="f">어디 근처에서 찾을까요?</p><div class="chips two from" style="grid-template-columns:repeat(${w.bs.length + 1},minmax(0,1fr))">${w.bs.map(x => `<button data-a="nbase" data-k="${x.k}" aria-pressed="${!w.me && w.base === x}"><small>${x.tag}</small><span class="ell">${esc(x.name)}</span></button>`).join('')}<button data-a="nbase" data-k="me" aria-pressed="${w.me}"><small>지금</small><span>내 위치</span></button></div>` : ''}${needSpot(i) && w.bs.length && !w.me ? `<p class="tip">${esc(i.place)}의 위치를 몰라 ${w.base.tag} 근처에서 찾습니다. 일정에서 [지도에서 위치 찾기]를 하면 그 근처에서 찾습니다.</p>` : ''}
${N.kindOf(i.type) === 'meal' ? `<div class="chips four">${N.foods(S.trip.country).map(([k, t]) => `<button data-a="nsub" data-k="${k}" aria-pressed="${w.sub === k}">${t}</button>`).join('')}</div>` : ''}
${w.err ? `<p class="warn">${esc(w.err)}</p>` : !r ? '<div class="wait"><i class="spin"></i><b>찾는 중입니다</b></div>' : `<div class="spots">${r.open.map(spotRow).join('') || '<p class="blank">그 시각에 문 여는 곳을 찾지 못했습니다.</p>'}${r.shut.length ? `<button class="more" data-a="nmore">그 시각에 닫는 곳 ${r.shut.length}개 ${w.more ? '접기' : '보기'}</button>${w.more ? r.shut.map(spotRow).join('') : ''}` : ''}</div><p class="gm" translate="no">Google Maps</p>`}
<div class="btns" style="margin-top:14px"><a class="btn" ${out(P.nearUrl(nm, b, S.trip.city || S.trip.country, kr(b || w)))}>${P.mapName(kr(b || w))}</a><button class="btn" data-a="swap" data-id="${w.id}">직접 적기</button></div>`);
}
function pickSheet(pid) {
  const w = nr, i = find(w.id), p = [...w.r.open, ...w.r.shut].find(x => x.id === pid); if (!p) return;
  sheet(`<h3>${esc(p.name)}</h3>${p.o && !p.o.on ? `<p class="warn">${T.clockOf(w.when, P.tzOf(i, S.trip))}에는 문을 열지 않습니다.</p>` : ''}<dl>${p.raw ? `<dt>현지 이름</dt><dd>${esc(p.raw)}</dd>` : ''}${p.what ? `<dt>종류</dt><dd>${esc(p.what)}</dd>` : ''}${inn() ? '' : `<dt>영업</dt><dd>${esc(N.openTxt(p.o))}</dd>`}<dt>거리</dt><dd class="num">${w.at.name ? `${esc(w.at.name)}에서 ` : '지금 계신 곳에서 '}${N.far(p.km)}</dd>${p.r ? `<dt>별점</dt><dd class="num">${p.r.toFixed(1)} (${p.n.toLocaleString()}명)</dd>` : ''}</dl><p class="gm" translate="no">Google Maps</p>
<div class="btns"${p.tel ? '' : ' style="grid-template-columns:1fr"'}><a class="btn" ${out(p.url || P.nearUrl(p.name, p))}>사진과 후기</a>${p.tel ? `<a class="btn" ${telAttr(p.tel)}>${I('tel')}전화</a>` : ''}</div><button class="btn p" style="margin:10px 0" data-a="nput" data-p="${esc(p.id)}">이 장소로 ${i.place ? '바꾸기' : '정하기'}</button><button class="btn" data-a="nback">목록으로</button>`);
}
// 이름이나 짧은 지도 링크로 적은 곳의 위치 찾기. 같은 이름의 다른 곳이 들어가지 않게, 찾은 곳 가운데 사람이 고른다
let wh = null; const asked = new Map();
const WLIM = { limit: '오늘 위치를 찾을 수 있는 횟수를 다 썼습니다. 돈이 나가지 않게 하루 20번에서 멈춥니다.', limitm: '이번 달에 위치를 찾을 수 있는 횟수를 다 썼습니다. 돈이 나가지 않게 한 달 300번에서 멈춥니다.', what: '위치 찾기는 서버를 새로 올린 뒤에 쓸 수 있습니다.' };
const canAsk = i => connected() && navigator.onLine && needSpot(i);
function where(id, fresh) { const i = find(id); if (!i) return; wh = { id, t: askText(i, S.trip), url: i.lat ? '' : i.url || '', fresh, n: 0 }; seek(); }
async function seek() {
  const w = wh, n = ++w.n, key = w.t + '|' + w.url, live = () => wh === w && w.n === n && sheetOpen() && $('#where'); w.list = null; w.err = ''; whereSheet();
  try {
    if (!connected()) throw { code: 'off' }; if (!navigator.onLine) throw { code: 'net' };
    const l = asked.get(key) || (await api({ a: 'where', t: w.t, url: w.url }, 30000)).list; asked.set(key, l); if (!live()) return; w.list = l;
  } catch (e) { if (!live()) return; console.warn('위치 찾기', e.code || e.message); w.err = WLIM[e.code] || WHY[e.code] || '찾지 못했습니다. 잠시 뒤 다시 찾아 주세요.'; }
  whereSheet();
}
function whereSheet() {
  const w = wh, i = find(w.id); if (!i) return void closeSheet();
  sheet(`<h3 id="where">지도에서 위치 찾기</h3><p class="sub">${w.fresh ? '일정은 저장했습니다. ' : ''}${w.list?.length ? '맞는 곳을 누르면 지도에 나옵니다.' : esc(i.place)}</p>
${w.err ? `<p class="warn">${esc(w.err)}</p>` : !w.list ? '<div class="wait"><i class="spin"></i><b>찾는 중입니다</b></div>' : w.list.length ? w.list.map((p, k) => `<button class="li" data-a="wput" data-k="${k}"><span class="sp"><b>${esc(p.name)}</b><small>${esc([p.raw, p.addr].filter(Boolean).join(', '))}</small></span>${I('r')}</button>`).join('') + '<p class="gm" translate="no">Google Maps</p>' : '<p class="blank">찾지 못했습니다. 이름을 바꿔 다시 찾아 주세요.</p>'}
${w.list || w.err ? `<form data-f="where"><label class="f">다른 이름으로 찾기<input name="t" value="${esc(w.t)}" maxlength="120" autocomplete="off" required></label><button class="btn" style="margin-top:12px">다시 찾기</button></form>` : ''}`);
}
const KIND = [['meal', '식사'], ['massage', '마사지'], ['shop', '쇼핑'], ['golf', '골프'], ['move', '이동'], ['etc', '그 밖']];
function edit(id) {
  const i = id ? find(id) : { date: day, time: '', end: '', type: 'meal', title: '', place: '', memo: '', phone: '' };
  const k = KIND.some(x => x[0] === i.type) ? i.type : '';
  sheet(`<h3>${id ? '일정 고치기' : '일정 넣기'}</h3><form data-f="item" data-id="${id || ''}"><div class="chips g3" data-kinds>${KIND.map(x => `<button type="button" data-a="kind" data-k="${x[0]}" aria-pressed="${x[0] === k}">${x[1]}</button>`).join('')}</div><input type="hidden" name="type" value="${esc(i.type)}">
<label class="f">할 일<input name="title" value="${esc(i.title)}" placeholder="비우면 종류 이름" autocomplete="off"></label><label class="f">장소<input name="place" value="${esc(i.place)}" placeholder="이름이나 지도 링크" autocomplete="off"></label>
<div class="f2"><label class="f">날짜<input type="date" name="date" value="${i.date}" min="${S.trip.from}" max="${S.trip.to}" required></label><label class="f">시각<input type="time" name="time" value="${esc(i.time)}" required></label></div>
<label class="f">전화<input type="${i.phone === '예시' ? 'text' : 'tel'}" name="phone" value="${esc(i.phone || '')}" autocomplete="off"></label><label class="f">메모<textarea name="memo" rows="2">${esc(i.memo)}</textarea></label>
<label class="ck"><input type="checkbox" name="fixed"${i.fixed ? ' checked' : ''}><span>시각을 바꿀 수 없음 <span class="sub sm">티오프, 비행기</span></span></label><button class="btn p" style="margin-top:12px">저장</button></form>`);
}
// next: 저장한 뒤 창을 닫지 않고 이어서 열 창
async function commit(fn, msg, redraw, next) {
  try { await changeItems(fn); } catch { toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return; }
  if (next?.()) return void redraw(); closeSheet(); redraw(); toast(msg, ['되돌리기', 'undo']);
}
function setPlace(i, raw) {
  const p = P.readPlace(raw); i.place = p.name || (p.url ? '지도에서 고른 곳' : ''); i.url = p.url; i.lat = p.lat ?? null; i.lng = p.lng ?? null; i.gid = '';
}
export const acts = {
  day: (b, r) => { day = b.dataset.d; showPast = false; spot = 0; r(false); scrollTo(0, 0); }, mode: (b, r) => { mode = b.dataset.m; spot = 0; r(); },
  // 번호를 누르면 지도에서 그곳만 크게. 목록을 보고 있었으면 지도를 펴고 그리로 올린다
  spot: (b, r) => { const n = +b.dataset.n; spot = n === spot ? 0 : n; mode = 'map'; r(); if (!matchMedia('(min-width:640px)').matches) $('.hd')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, past: (b, r) => { showPast = !showPast; r(); },
  daysend: () => send(P.dayText(S.trip.name, `${T.mnum(day)}월 ${T.dnum(day)}일 ${T.wday(day)}요일`, P.dayItems(S.items, day))),
  item: b => detail(b.dataset.id), hgo,
  swap: b => swap(b.dataset.id), edit: b => edit(b.dataset.id), new: () => edit(), late: b => late(b.dataset.id, +b.dataset.n),
  kind: b => { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('[name=type]', b.form || b.closest('form')).value = b.dataset.k; },
  doLate: (b, r) => { const p = P.shiftPlan(S.items, b.dataset.id, +b.dataset.n), m = b.dataset.one ? p.move.slice(0, 1) : p.move; commit(() => m.forEach(x => { const i = find(x.id); i.time = x.to; i.end = x.end; }), `일정 ${m.length}개를 옮겼습니다`, r); },
  swapTo: (b, r) => { const x = find(b.dataset.from); commit(() => Object.assign(find(b.dataset.id), { place: x.place, lat: x.lat, lng: x.lng, url: x.url || '', gid: x.gid || '', phone: x.phone || '', v: '' }), '장소를 바꿨습니다', r); },
  near: b => near(b.dataset.id), nbase: b => { const k = b.dataset.k, me = k === 'me', x = nr.bs.find(y => y.k === k) || nr.base; if (nr.me === me && nr.base === x && !nr.err) return; nr.me = me; nr.base = x; nr.at = null; look(); }, nsub: b => { if (nr.sub === b.dataset.k && !nr.err) return; nr.sub = b.dataset.k; look(); },
  nmore: () => { nr.more = !nr.more; const y = $('#sheet').scrollTop; nearSheet(); $('#sheet').scrollTop = y; }, npick: b => { nr.y = $('#sheet').scrollTop; pickSheet(b.dataset.p); }, nback: () => { nearSheet(); $('#sheet').scrollTop = nr.y || 0; },
  nput: (b, r) => { const p = [...nr.r.open, ...nr.r.shut].find(x => x.id === b.dataset.p), i = find(nr.id), was = i.place; commit(() => Object.assign(find(nr.id), { place: p.name, lat: p.lat, lng: p.lng, url: p.url, gid: p.id, phone: p.tel, v: '' }), was ? '장소를 바꿨습니다' : '장소를 정했습니다', r); },
  wfind: b => where(b.dataset.id),
  wput: (b, r) => { const p = wh.list?.[+b.dataset.k], i = find(wh.id); if (!p || !i) return void closeSheet(); commit(() => { const x = find(wh.id); if (!x.place || x.place === '지도에서 고른 곳') x.place = p.name; Object.assign(x, { lat: p.lat, lng: p.lng, gid: p.id || '', url: p.url || x.url || '' }); }, '지도에 넣었습니다', r); },
  del: (b, r) => { const i = find(b.dataset.id); commit(() => { S.items = S.items.filter(x => x !== i); }, `${title(i)} 일정을 지웠습니다`, r); },
  undo: async (b, r) => { if (await undoItems()) { r(); toast('되돌렸습니다'); } }
};
export const forms = {
  swap: (f, r) => { const i = find(f.dataset.id), raw = f.t.value.trim(); if (!raw) return; commit(() => { setPlace(i, raw); i.phone = ''; i.v = ''; }, '장소를 바꿨습니다', r, () => canAsk(i) && (where(i.id, 1), true)); },
  where: f => { const t = f.t.value.trim(); if (!t) return; wh.t = t; wh.url = ''; seek(); },
  item: (f, r) => {
    const g = n => f[n].value.trim(), id = f.dataset.id, kn = (KIND.find(k => k[0] === g('type')) || [, '일정'])[1];
    if (g('date') < S.trip.from || g('date') > S.trip.to) { toast('여행 날짜 안에서 골라 주세요'); return; }
    let sid = '', moved = false;
    commit(() => {
      let i = id && find(id); if (!i) S.items.push(i = { id: uid(), end: '', url: '', lat: null, lng: null });
      if (T.mins(i.end) !== null && T.mins(i.time) !== null) i.end = T.hhmm(T.mins(i.end) + T.mins(g('time')) - T.mins(i.time));
      sid = i.id; if (g('place') !== (i.place || '')) { setPlace(i, g('place')); moved = true; }
      Object.assign(i, { date: g('date'), time: g('time'), type: g('type'), title: g('title') || kn, phone: g('phone'), memo: g('memo'), fixed: f.fixed.checked });
      day = i.date;
    }, id ? '고쳤습니다' : '일정을 넣었습니다', r, () => moved && canAsk(find(sid)) && (where(sid, 1), true));
  }
};
