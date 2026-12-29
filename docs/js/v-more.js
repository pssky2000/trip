// 전체에서 여는 것: 스코어, 사진, 연락처, 번역, 교통
import { G, S, change, members, uid, addPhoto, photo, readTrip } from './store.js';
import { carried, tidyTel, missing } from './pubtel.js';
import * as T from './time.js';
import * as P from './plan.js';
import * as R from './more.js';
import { locked, solo } from './data.js';
import { meId, isMember } from './me.js';
import { connected } from './sync.js';
import { shrink, fakePhoto } from './doc.js';
import { THAI, LANG } from './phrases.js';
import { I, $, esc, sheet, closeSheet, toast, telAttr, out, full } from './ui.js';
const lock = () => locked(S.trip, T.now()), today = () => T.dayOf(T.now(), S.trip.tz), day = d => `${T.mnum(d)}월 ${T.dnum(d)}일 ${T.wday(d)}`, nameOf = id => members().find(m => m.id === id)?.name || '';
export const top = (t, h = '#all', b = '전체') => `<a class="back" href="${h}">${I('l')}${b}</a><h1>${t}</h1>`;
async function commit(keys, fn, msg, r) { try { await change(keys, fn); } catch (e) { console.error(e); toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return false; } closeSheet(); r(1); toast(msg, ['되돌리기', 'undo']); return true; }

// ── 스코어 ──
const mine = who => !lock() && (!isMember() || who === meId());
export function score(v) {
  const rs0 = R.rounds(S.items, S.scores), rs = rs0.filter(r => r.date <= today() || S.scores.some(s => s.item === r.id)), later = rs0.filter(r => !rs.includes(r)), ms = members(), avg = R.averages(ms, rs, S.scores), many = avg.some(a => a.n > 1);
  v.innerHTML = top('스코어') + (rs.map(r => `<h2 class="sec">${T.dnum(r.date)}일 ${esc(r.place)}</h2>` + ms.map(m => {
    const s = S.scores.find(x => x.item === r.id && x.who === m.id), t = R.totalOf(s), ok = mine(m.id), sub = s ? [s.out && `전반 ${s.out}`, s.inn && `후반 ${s.inn}`].filter(Boolean).join(', ') : '', tag = ok ? 'button' : 'div';
    return `<${tag} class="ln sc"${ok ? ` data-a="sc" data-id="${r.id}" data-m="${m.id}"` : ''}><span class="sp"><b>${esc(m.name)}</b>${sub ? `<small class="num">${sub}</small>` : ''}</span>${t ? `<b class="num tot">${t}</b>` : ok ? `<span class="no2">${s ? '이어 적기' : '적기'}</span>` : `<span class="sub">${s ? '9홀만' : '아직 없음'}</span>`}</${tag}>`; }).join('')
    + cards(r)).join('') || (later.length ? '' : '<p class="blank">골프 일정이 없습니다.<br>일정에 골프를 넣으면 여기에 나옵니다.</p>'))
    + (many ? `<h2 class="sec">여행 평균</h2>${avg.map(a => `<div class="ln sc"><span class="sp"><b>${esc(nameOf(a.id))}</b><small>${a.n}번 침</small></span><b class="num tot">${a.avg ? a.avg.toFixed(1) : '-'}</b></div>`).join('')}` : '');
  if (later.length) v.insertAdjacentHTML('beforeend', `<h2 class="sec">앞으로 칠 곳</h2>${later.map(r => `<div class="ln sc"><span class="sp"><b>${esc(r.place)}</b><small class="num">${day(r.date)} ${esc(r.time)}</small></span></div>`).join('')}`);
  fill(v);
}
const cards = r => { const a = S.pics.filter(p => p.card === r.id); return a.length || !lock() ? `<div class="cardrow">${a.map(p => thumb(p)).join('')}${lock() ? '' : `<label class="btn addc">${I('cam')}스코어카드 사진<input type="file" accept="image/*" multiple class="hid" data-c="phfile" data-card="${r.id}"></label>`}</div>` : ''; };
function scForm(item, who) {
  const r = R.rounds(S.items, S.scores).find(x => x.id === item), s = S.scores.find(x => x.item === item && x.who === who) || {}, inp = (n, t, v) => `<label class="f">${t}<input name="${n}" class="bign num" inputmode="numeric" maxlength="3" value="${v || ''}" data-i="sc"></label>`;
  sheet(`<h3>${esc(nameOf(who))} 점수</h3><p class="sub">${T.dnum(r.date)}일 ${esc(r.place)}</p><form data-f="score" data-id="${item}" data-m="${who}" autocomplete="off"><div class="f2">${inp('out', '전반 9홀', s.out)}${inp('inn', '후반 9홀', s.inn)}</div>${inp('total', '합계', R.totalOf(s))}<p class="tip">전반과 후반을 적으면 합계는 저절로 나옵니다. 합계만 적어도 됩니다.</p><button class="btn p" style="margin-top:16px">저장</button></form>`);
}

// ── 사진 ──
const thumb = p => `<button class="ph" data-a="phv" data-id="${p.id}" aria-label="${esc(day(p.date))} ${esc(nameOf(p.by))} 사진"><img data-ph="${p.id}" alt=""></button>`, urls = new Map();
async function src(p, small) { if (p.fake !== undefined) return fakePhoto(p.fake); const k = `${S.trip.id}/${p.id}/${small ? 1 : 0}`; if (!urls.has(k)) { const b = await photo(p.id, small); if (!b) return ''; urls.set(k, URL.createObjectURL(b)); } return urls.get(k); }
export async function fill(root) { for (const el of root.querySelectorAll('img[data-ph]')) { const p = [...S.pics, ...S.notes].find(x => x.id === el.dataset.ph); if (p) try { const u = await src(p, !!S.pics.includes(p)); if (u) el.src = u; } catch (e) { console.error(e); } } }
const sorted = () => S.pics.filter(p => !p.card).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
export function pics(v) {
  const a = sorted(), ds = [...new Set(a.map(p => p.date))];
  v.innerHTML = top('사진') + (lock() ? '' : `<label class="btn p" style="margin-top:14px">${I('plus')}사진 올리기<input type="file" accept="image/*" multiple class="hid" data-c="phfile"></label><p class="tip">찍은 날에 맞춰 들어갑니다. ${connected() ? '함께 가는 사람이 모두 볼 수 있습니다.' : '이 폰에만 저장됩니다.'}</p>`)
    + (ds.map(d => { const l = a.filter(p => p.date === d); return `<h2 class="sec">${day(d)} <span class="cnt">${l.length}장</span></h2><div class="grid">${l.map(thumb).join('')}</div>`; }).join('') || '<p class="blank">아직 사진이 없습니다.</p>');
  fill(v);
}
async function upload(list, card, r) {
  if (lock()) return void toast('지난 여행이라 보기만 됩니다'); const recs = []; let bad = 0; toast(`사진 ${list.length}장을 넣는 중입니다`);
  for (const f of list) try {
    const id = 'p' + uid(), t = f.lastModified || T.now(), d = T.dayOf(t, S.trip.tz), ok = d >= S.trip.from && d <= S.trip.to, rd = card && R.rounds(S.items, S.scores).find(x => x.id === card), td = today(), base = td < S.trip.from ? S.trip.from : td > S.trip.to ? S.trip.to : td;
    await addPhoto(id, await shrink(f, 2000, .86), await shrink(f, 420, .8)); recs.push({ id, date: rd ? rd.date : ok ? d : base, time: T.clockOf(t, S.trip.tz), by: meId(), ...(card ? { card } : {}) });
  } catch (e) { console.error(e); bad++; }
  if (recs.length && await commit(['pics'], () => S.pics.push(...recs), `사진 ${recs.length}장을 넣었습니다${bad ? `, ${bad}장은 열지 못했습니다` : ''}`, r)) return; if (bad) toast('사진을 열지 못했습니다');
}
function viewer(id) {
  const p0 = S.pics.find(x => x.id === id), list = p0?.card ? S.pics.filter(x => x.card === p0.card) : sorted(); let n = list.indexOf(p0); if (n < 0) return; const d = full('big phv', '사진'); let x0 = null;
  const show = async () => { const p = list[n], own = !lock() && (!isMember() || p.by === meId()); d.innerHTML = `<div class="pt"><span class="sp"><b>${day(p.date)}${p.card ? ', 스코어카드' : ''}</b><small>${esc(nameOf(p.by))} 올림, ${n + 1} / ${list.length}</small></span><button data-x>닫기</button></div><img alt="여행 사진" draggable="false"><div class="pb"><button data-n="-1"${n ? '' : ' disabled'} aria-label="앞 사진">${I('l')}</button><button data-save>${I('down')}폰에 저장</button>${own ? `<button data-a="phdel" data-id="${p.id}">지우기</button>` : ''}<button data-n="1"${n < list.length - 1 ? '' : ' disabled'} aria-label="다음 사진">${I('r')}</button></div>`; const u = await src(p); if (list[n] === p && u) $('img', d).src = u; };
  const step = k => { if (list[n + k]) { n += k; show(); } };
  d.addEventListener('click', e => { if (e.target.closest('[data-x]')) return history.back(); const b = e.target.closest('[data-n]'); if (b) step(+b.dataset.n); if (e.target.closest('[data-save]')) Object.assign(document.createElement('a'), { href: $('img', d).src, download: `여행사진_${list[n].date}_${n + 1}.${list[n].fake !== undefined ? 'svg' : 'jpg'}` }).click(); });
  d.addEventListener('pointerdown', e => { x0 = e.clientX; }); d.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) step(e.clientX < x0 ? 1 : -1); x0 = null; }); show();
}

// ── 연락처 ──
const ROLE = [['help', '긴급 전화'], ['embassy', '대사관'], ['car', '차량'], ['agency', '예약한 곳'], ['hotel', '숙소'], ['airline', '항공사'], ['insurance', '보험사'], ['etc', '그 밖']], GR = [['급할 때', ['help', 'embassy']], ['예약한 곳', ['car', 'agency', 'hotel', 'airline', 'insurance']], ['그 밖', ['etc']]];
const phoneTxt = p => p === '예시' ? '예시 번호' : p || '번호 없음', call = (n, p) => p ? `<a class="call" ${telAttr(p)} aria-label="${esc(n)}에 전화">${I('tel')}</a>` : '';
export function tel(v) {
  const mine = S.vouchers.filter(x => x.kind === 'flight' && x.airline).map(x => x.airline), other = c => c.role === 'airline' && c.airline && mine.length && !mine.includes(c.airline); // 우리가 예약하지 않은 항공사
  const ed = !lock() && !isMember(), row = c => `<div class="ln ct"><${ed ? `button class="sp" data-a="cedit" data-id="${c.id}"` : 'span class="sp"'}><b>${esc(c.name)}</b><small>${esc([phoneTxt(c.phone), c.note].filter(Boolean).join(', '))}</small></${ed ? 'button' : 'span'}>${call(c.name, c.phone)}</div>`;
  v.innerHTML = top('연락처') + `${solo(S.trip) ? '' : '<h2 class="sec">함께 간 사람</h2>'}${(solo(S.trip) ? [] : members()).map(m => `<div class="ln ct"><span class="sp"><b>${esc(m.name)}</b><small>${esc(phoneTxt(m.phone))}</small></span>${call(m.name, m.phone)}</div>`).join('')}` + GR.map(([t, ks]) => { const a = S.contacts.filter(c => (ks.includes(c.role) && !other(c)) || (t === '그 밖' && (other(c) || !ROLE.some(x => x[0] === c.role)))); return a.length ? `<h2 class="sec">${t}</h2>${a.map(row).join('')}` : ''; }).join('') + (ed ? `<button class="btn" style="margin-top:22px" data-a="cedit">${I('plus')}연락처 넣기</button><div id="oldt"></div>` : '');
  if (ed) oldTel().then(a => { const e = $('#oldt', v); if (e && a.length) e.innerHTML = `<button class="btn" style="margin-top:10px" data-a="oldtel">지난 여행 연락처 정리</button><p class="tip">지난 여행에서 딸려 온 연락처가 ${a.length}개 있습니다.</p>`; }).catch(e => console.warn('지난 연락처', e.message));
}
// 이 여행보다 먼저 간 같은 나라 여행에서 딸려 온 연락처
async function oldTel() { const tr = S.trip, cs = S.contacts, o = await Promise.all(G.trips.filter(t => t.id !== tr.id && t.country === tr.country && t.from < tr.from).map(t => readTrip(t.id, 'contacts'))); return carried(tr, cs, o.flat()); }
async function oldForm() {
  const a = await oldTel(); if (!a.length) return void toast('정리할 연락처가 없습니다'); const m = missing(S.trip, S.contacts);
  sheet(`<h3>지난 여행 연락처 정리</h3><p>표시된 연락처를 이 여행에서 뺍니다. 계속 쓸 것은 표시를 지워 주세요. 지난 여행에는 그대로 남습니다.</p><form data-f="oldtel">${a.map(c => `<label class="ck"><input type="checkbox" name="out" value="${esc(c.id)}" checked><span>${esc(c.name)} <span class="sub sm">${esc(phoneTxt(c.phone))}</span></span></label>`).join('')}${m.length ? `<p class="f">새로 넣을 공용 번호</p>${m.map(c => `<p>${esc(c.name)} <span class="sub sm num">${esc(c.phone)}</span></p>`).join('')}` : ''}<button class="btn p" style="margin-top:18px">정리하기</button></form>`);
}
function cForm(id) { const c = S.contacts.find(x => x.id === id) || { role: 'etc' }; sheet(`<h3>연락처 ${id ? '고치기' : '넣기'}</h3><form data-f="contact" data-id="${id || ''}" autocomplete="off"><label class="f">이름<input name="name" value="${esc(c.name)}" required maxlength="40"></label><label class="f">전화번호<input name="phone" type="${c.phone === '예시' ? 'text' : 'tel'}" value="${esc(c.phone)}" required></label><label class="f">어떤 곳<select name="role">${ROLE.map(([k, t]) => `<option value="${k}"${k === c.role ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">메모<input name="note" value="${esc(c.note)}" maxlength="60"></label><button class="btn p" style="margin-top:18px">저장</button></form>${id ? `<button class="btn r" data-a="cdel" data-id="${id}">연락처 지우기</button>` : ''}`); }

// ── 번역 ──
let rev = false, cat = '', said = null, asked = 0;
const lang = () => LANG[S.trip.country] || ['en', '영어', 'en-US'], and = /Android/i.test(navigator.userAgent), q = encodeURIComponent;
const gtx = async (t, a, b) => { const c = new AbortController(), k = setTimeout(() => c.abort(), 9000); try { const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${a}&tl=${b}&dt=t&q=${q(t)}`, { signal: c.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); const s = ((await r.json())[0] || []).map(x => x[0] || '').join(''); if (!s) throw new Error('빈 답'); return s; } finally { clearTimeout(k); } };
const appUrl = k => { const [l] = lang(); if (k === 'papago') { const w = `https://papago.naver.com/?sk=ko&tk=${l}`; return and ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.naver.labs.translator;S.browser_fallback_url=${q(w)};end` : w; } const p = `translate.google.com/?sl=ko&tl=${l}&op=translate`; return and ? `intent://${p}#Intent;scheme=https;package=com.google.android.apps.translate;S.browser_fallback_url=${q('https://' + p)};end` : 'https://' + p; };
const appA = u => and ? `href="${esc(u)}"` : out(u);
export function talk(v) {
  const [, ln] = lang(), th = S.trip.country === '태국', cs = Object.keys(THAI).filter(c => c !== '골프' || R.isGolf(S.trip, S.items, S.scores)); if (!cs.includes(cat)) cat = cs[0];
  v.innerHTML = top('번역') + `<div class="chips two"><button data-a="tdir" data-v="" aria-pressed="${!rev}">한국어를 ${ln}로</button><button data-a="tdir" data-v="1" aria-pressed="${rev}">${ln}를 한국어로</button></div><form data-f="talk"><textarea name="t" class="tbox" rows="2" maxlength="400" required placeholder="${rev ? ln + ' 글을 붙여 넣기' : '예: 얼음 좀 더 주세요'}" aria-label="번역할 말">${esc(said?.q)}</textarea><button class="btn p">번역하기</button></form><div id="tres" aria-live="polite">${result()}</div>
<div class="btns"><a class="btn" ${appA(appUrl('google'))}>구글 번역 앱</a><a class="btn" ${appA(appUrl('papago'))}>파파고 앱</a></div><p class="tip">메뉴판 사진이나 말로 하는 번역은 앱이 더 편합니다.</p>`
    + (th ? `<h2 class="sec">자주 쓰는 말</h2><div class="tabs2" role="group" aria-label="자주 쓰는 말 종류">${cs.map(c => `<button data-a="tcat" data-c1="${c}" aria-pressed="${c === cat}">${c}</button>`).join('')}</div>${THAI[cat].map((x, i) => `<button class="ln" data-a="tbig" data-n="${i}"><span class="sp"><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span>${I('r')}</button>`).join('')}` : '');
}
const result = () => !said ? '' : said.busy ? '<div class="wait" role="status"><span class="spin"></span><b>번역하는 중입니다</b></div>' : said.err ? '<p class="warn">번역하지 못했습니다. 인터넷을 확인하거나 아래 번역 앱을 써 주세요.</p>' : `<div class="tout"><p class="tbig">${esc(said.a)}</p>${said.back ? `<p class="sub">뜻 확인: ${esc(said.back)}</p>` : ''}${said.en ? `<p class="sub">영어: ${esc(said.en)}</p>` : ''}${said.rev ? '' : '<div class="btns"><button class="btn" data-a="tsay">소리 듣기</button><button class="btn" data-a="tbig">크게 보여 주기</button></div>'}</div>`;
let big = '';
function say(t) { if (!window.speechSynthesis) return void toast('이 폰에서는 소리가 나지 않습니다'); const [, ln, vo] = lang(), vs = speechSynthesis.getVoices(); if (vs.length && !vs.some(x => x.lang.replace('_', '-').startsWith(vo.split('-')[0]))) return void toast(`이 폰에 ${ln} 소리가 없습니다. 글자를 보여 주세요.`); speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { lang: vo, rate: .9 })); }

// ── 교통 ──
const GRAB = ['태국', '베트남', '필리핀', '말레이시아', '싱가포르'], BOLT = ['태국', '말레이시아'];
const ride = (k, p) => !and ? 'href="#" data-a="onphone"' : k === 'bolt' ? 'href="intent://#Intent;scheme=bolt;package=ee.mtakso.client;end"' : `href="${esc(`intent://open?screenType=BOOKING${p ? `&dropOffLatitude=${p.lat}&dropOffLongitude=${p.lng}&dropOffAddress=${q(p.place)}` : ''}#Intent;scheme=grab;package=com.grabtaxi.passenger;end`)}"`;
export function move(v) {
  const g = GRAB.includes(S.trip.country), b = BOLT.includes(S.trip.country), td = today(), d = td < S.trip.from || td > S.trip.to ? S.trip.from : td, seen = new Set(), pick = l => l.filter(i => i.place && !i.home && i.type !== 'flight' && !seen.has(i.place) && seen.add(i.place));
  const pick2 = l => l.filter(i => i.place && !i.home && !['flight', 'hotel', 'rest'].includes(i.type));
  const hot = pick(S.items.filter(i => i.type === 'hotel')), at = x => P.dayItems(S.items, x), soon = at(d).filter(i => d !== td || P.at(i, S.trip) === null || P.at(i, S.trip) > T.now()), tmr = T.addDay(d, 1), nd = d === td && !pick2(soon).length && tmr <= S.trip.to ? tmr : d, now = pick(nd === d ? soon : at(tmr)), car = S.contacts.filter(c => c.role === 'car');
  const row = i => `<div class="ln ct"><span class="sp"><b>${esc(i.place)}</b><small>${esc(i.type === 'hotel' ? '숙소' : [i.time, i.title].filter(Boolean).join(' '))}</small></span><a class="mini" ${out(P.dirUrl(i, S.trip))}>길찾기</a>${g && i.lat ? `<a class="mini" ${ride('grab', i)}>그랩</a>` : ''}</div>`;
  v.innerHTML = top('교통') + (g || b ? `<div class="btns"${g && b ? '' : ' style="grid-template-columns:1fr"'}>${g ? `<a class="btn p" ${ride('grab')}>그랩 열기</a>` : ''}${b ? `<a class="btn p" ${ride('bolt')}>볼트 열기</a>` : ''}</div><p class="tip">${b ? '두 앱의 요금을 비교해 보세요. ' : ''}출발지는 지금 있는 곳으로 잡힙니다.</p>` : `<a class="btn p" style="margin-top:14px" ${out('https://www.google.com/maps/search/?api=1&query=' + q('역'))}>가까운 역 찾기</a>`)
    + (car.length ? `<h2 class="sec">예약한 차</h2>${car.map(c => `<div class="ln ct"><span class="sp"><b>${esc(c.name)}</b><small>${esc(phoneTxt(c.phone))}</small></span>${call(c.name, c.phone)}</div>`).join('')}` : '') + (hot.length ? `<h2 class="sec">숙소로 돌아가기</h2>${hot.map(row).join('')}` : '') + (now.length ? `<h2 class="sec">${nd === td ? '오늘 갈 곳' : nd === T.addDay(td, 1) ? '내일 갈 곳' : T.dnum(nd) + '일에 가는 곳'}</h2>${now.map(row).join('')}` : '') + (hot.length + now.length ? '' : '<p class="blank">일정에 장소를 넣으면 여기서 바로 갈 수 있습니다.</p>');
}

export const acts = {
  sc: b => { if (mine(b.dataset.m)) scForm(b.dataset.id, b.dataset.m); }, phv: b => viewer(b.dataset.id),
  phdel: async (b, r) => { const p = S.pics.find(x => x.id === b.dataset.id); if (!p || lock() || (isMember() && p.by !== meId())) return; history.back(); await new Promise(k => setTimeout(k, 150)); commit(['pics'], () => { S.pics = S.pics.filter(x => x !== p); }, '사진을 지웠습니다', r); },
  oldtel: () => oldForm(), cedit: b => cForm(b.dataset.id), cdel: (b, r) => commit(['contacts'], () => { S.contacts = S.contacts.filter(c => c.id !== b.dataset.id); }, '연락처를 지웠습니다', r),
  tdir: (b, r) => { rev = !!b.dataset.v; said = null; r(1); }, tcat: (b, r) => { const x = $('.tabs2').scrollLeft; cat = b.dataset.c1; r(1); const t = $('.tabs2'); t.scrollLeft = x; $('[aria-pressed=true]', t).scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, tsay: () => say(big || said?.a || ''), onphone: () => toast('폰에서 누르면 앱이 열립니다'),
  tbig: b => { const x = b.dataset.n === undefined ? [said.q, '', said.a] : THAI[cat][+b.dataset.n]; big = x[2]; sheet(`<p class="sub" style="margin-top:8px">${esc(x[0])}</p><p class="huge" lang="${lang()[0]}">${esc(x[2])}</p>${x[1] ? `<p class="how">${esc(x[1])}</p>` : ''}<button class="btn p" style="margin-top:18px" data-a="tsay">${I('say')}소리 듣기</button>`); }
};
export const forms = {
  score: (f, r) => { const { id, m } = f.dataset, x = R.readScore(f.out.value, f.inn.value, f.total.value), rd = R.rounds(S.items, S.scores).find(y => y.id === id); if (!mine(m)) return; if (x.err) return void toast(x.err); commit(['scores'], () => { S.scores = S.scores.filter(s => !(s.item === id && s.who === m)); if (!x.empty) S.scores.push({ id: uid(), item: id, date: rd.date, place: rd.place, who: m, ...x }); }, x.empty ? `${nameOf(m)} 점수를 지웠습니다` : `${nameOf(m)} 점수를 적었습니다`, r); },
  oldtel: (f, r) => { const out = [...f.querySelectorAll('[name=out]:checked')].map(x => x.value), m = missing(S.trip, S.contacts).length; if (!out.length && !m) return void closeSheet(); commit(['contacts'], () => { S.contacts = tidyTel(S.trip, S.contacts, out); }, [out.length && `${out.length}개를 뺐습니다`, m && `공용 번호 ${m}개를 넣었습니다`].filter(Boolean).join(', '), r); },
  contact: (f, r) => { const id = f.dataset.id, n = { name: f.elements.name.value.trim(), phone: f.phone.value.trim(), role: f.role.value, note: f.note.value.trim() }; commit(['contacts'], () => { const c = S.contacts.find(x => x.id === id); if (c) Object.assign(c, n); else S.contacts.push({ id: uid(), ...n }); }, id ? '고쳤습니다' : '연락처를 넣었습니다', r); },
  talk: async f => {
    const t = f.t.value.trim(); if (!t) return; const my = ++asked, tid = S.trip.id, [l] = lang(), rv = rev, put = x => { if (my !== asked || tid !== S.trip.id) return; said = x; const e = $('#tres'); if (e) e.innerHTML = result(); }; big = '';
    put({ q: t, busy: 1 }); try { const a = await gtx(t, rv ? 'auto' : 'ko', rv ? 'ko' : l); put({ q: t, a, rev: rv }); if (!rv) { const [en, back] = await Promise.all([l === 'en' ? '' : gtx(t, 'ko', 'en').catch(() => ''), gtx(a, l, 'ko').catch(() => '')]); put({ q: t, a, en, back }); } } catch (e) { console.warn(e); put({ q: t, err: 1 }); }
  }
};
export const changes = { phfile: (el, r) => { const a = [...el.files]; el.value = ''; if (a.length) upload(a, el.dataset.card, r); } };
export const inputs = { sc: el => { const f = el.form, x = R.readScore(f.out.value, f.inn.value, ''); if (el.name !== 'total' && x.total) f.total.value = x.total; } };
export const clear = () => { said = null; rev = false; };
