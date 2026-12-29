// 여행 목록, 여행 만들기·고치기, 함께 가는 사람
import { G, S, openTrip, readTrip, saveTrip, dropTrip, uid } from './store.js';
import { canSee, isChief, chiefOf } from './me.js';
import * as T from './time.js';
import * as D from './data.js';
import { LANDS, OTHER, DIFF, diffTz, diffTxt } from './lands.js';
import { freshTel, moveTel } from './pubtel.js';
import { I, $, esc, go, sheet, closeSheet, sheetOpen, toast, hush } from './ui.js';
const back = (h, t) => `<a class="back" href="${h}">${I('l')}${t}</a>`;
const span = t => `${t.from.slice(0, 4)}년 ${T.mnum(t.from)}월 ${T.dnum(t.from)}일부터 ${T.mnum(t.from) === T.mnum(t.to) ? '' : T.mnum(t.to) + '월 '}${T.dnum(t.to)}일`;
let F = null; // 쓰고 있는 여행 폼
let busy = false; // 여행을 열거나 저장하는 동안 또 누른 것은 무시한다
const once = fn => async (...a) => { if (busy) return; busy = true; try { await fn(...a); } finally { busy = false; } };

const tag = x => { const t = T.now(); return `<em class="tag ${D.status(x, t)}">${D.when(x, t)}</em>`; };
// 일정·바우처·경비 맨 윗줄: 어느 여행을 보는지, 지금 여행인지 지난 여행인지
// 날짜 줄(일정·바우처): 여행 첫날부터 끝날까지. 왼쪽에 달(고정), 고른 날은 네모로 채움, 토 파랑·일 빨강, 아래에 '오늘'. 화면을 내려도 위에 붙어 있다
export const dayBar = (ds, sel, td, act) => { let m = T.mnum(ds[0]); return `<div class="days"><div class="dr"><button class="mo" data-a="cal" aria-label="${m}월 달력 열기"><b>${m}월</b>${I('d')}</button><div class="dl">${ds.map(d => { const t = d === td, w = T.wday(d), mo = T.mnum(d) !== m ? (m = T.mnum(d)) + '/' : ''; return `<button data-a="${act}" data-d="${d}" class="${d < td ? 'gone ' : ''}${w === '토' ? 'sat' : w === '일' ? 'sun' : ''}" aria-pressed="${d === sel}" aria-label="${T.mnum(d)}월 ${T.dnum(d)}일 ${w}요일${t ? ', 오늘' : ''}"><span class="dc">${w}<b class="num">${mo}${T.dnum(d)}</b></span>${t ? '<i>오늘</i>' : ''}</button>`; }).join('')}</div></div></div>`; };
export const bar = () => `<div class="bar"><button class="tripn ${D.status(S.trip, T.now())}" data-a="tpick" aria-label="${esc(S.trip.name)}, ${D.when(S.trip, T.now())}. 여행 바꾸기">${tag(S.trip)}<span>${esc(S.trip.name)}</span>${I('d')}</button>${D.status(S.trip, T.now()) === 'past' ? '' : `<a class="sosb" href="#sos">${I('sos')}급할 때</a>`}</div>`;

export function list(v) {
  if (F?.id) F = null;
  const t = T.now(), sec = (k, h, up) => { const a = G.trips.filter(x => D.status(x, t) === k).sort((a, b) => (a.from < b.from ? -1 : 1) * (up ? 1 : -1)); return a.length ? `<h2 class="sec">${h}</h2>` + a.map(x => `<div class="tr${x.id === S.trip.id ? ' on' : ''}"><button class="sp" data-a="topen" data-id="${x.id}"><b>${esc(x.name)}</b><small class="num">${span(x)}</small><small>${esc([x.country, x.city].filter(Boolean).join(' '))}, ${D.solo(x) ? '혼자' : x.members.length + '명'}${x.id === S.trip.id ? ', <em>지금 보는 여행</em>' : ''}</small></button><button class="ed" data-a="tedit" data-id="${x.id}" aria-label="${esc(x.name)} 고치기">고치기</button></div>`).join('') : ''; };
  v.innerHTML = back('#all', '전체') + '<h1>여행 목록</h1>' + sec('now', '지금 여행', 1) + sec('next', '다가오는 여행', 1) + sec('past', '지난 여행') + `<a class="btn p" style="margin-top:26px" href="#trip/new">${I('plus')}새 여행 만들기</a>`;
}

const blank = () => ({ id: '', name: '', land: '태국', landName: '', diff: -2, city: '', from: '', to: '', way: 'club', people: structuredClone(G.people), was: structuredClone(G.people), sel: [] });
// 화면에서는 네 가지로 고르지만, '나 혼자'는 '우리 집 돈으로'와 같은 셈이라 그렇게 적는다
const wayOf = tr => D.solo(tr) ? 'solo' : tr.way || 'club';
// 나: 총무를 정해 둔 가장 최근 여행의 총무
const myself = () => { const a = [...G.trips].sort((a, b) => a.from < b.from ? 1 : -1), t = a.find(x => x.members.some(m => m.id === x.chief)) || a[0]; return t ? chiefOf(t) : ''; };
function of(tr) {
  const known = !!LANDS[tr.country];
  return { id: tr.id, name: tr.name, land: known ? tr.country : OTHER, landName: known ? '' : tr.country, diff: DIFF.find(d => diffTz(d) === tr.tz) ?? 0, city: tr.city || '', from: tr.from, to: tr.to, way: wayOf(tr), people: structuredClone(G.people), was: structuredClone(G.people), sel: structuredClone(tr.members) };
}
// 화면을 다시 그리기 전에 적던 글을 챙긴다
function grab() { const f = $('#tripf'); if (f) ['name', 'land', 'landName', 'diff', 'city', 'from', 'to', 'way'].forEach(k => { if (f[k]) F[k] = k === 'diff' ? +f[k].value : f[k].value.trim(); }); if (f) F.sel.forEach(m => { if (f['home_' + m.id]) { m.home = +f['home_' + m.id].value; m.w = +f['w_' + m.id].value; } }); }
const WAYS = [['club', '회비를 걷어 함께', '모임 여행. 회원별로 정산합니다'], ['home', '우리 집 돈으로', '우리 가족끼리. 정산이 없습니다'], ['homes', '여러 집이 나눠 내기', '친척이나 친구네와 함께. 집끼리 정산합니다'], ['solo', '나 혼자', '혼자 가는 여행. 정산도 초대도 없습니다']];
export function form(v, sub) {
  if (sub === 'edit') { if (F?.id !== S.trip.id) F = of(S.trip); } else if (!F || F.id) F = blank();
  const sel = F.sel.map(m => F.people.find(p => p.id === m.id)).filter(Boolean), rest = F.people.filter(p => !F.sel.some(m => m.id === p.id));
  v.innerHTML = back('#trips', '여행 목록') + `<h1>${F.id ? '여행 고치기' : '새 여행 만들기'}</h1><form id="tripf" data-f="trip" autocomplete="off">
<label class="f">여행 이름<input name="name" value="${esc(F.name)}" placeholder="비우면 연도와 나라" maxlength="30"></label>
<div class="f2"><label class="f">나라<select name="land" data-c="land">${[...Object.keys(LANDS), OTHER].map(k => `<option${k === F.land ? ' selected' : ''}>${k}</option>`).join('')}</select></label><label class="f">도시<input name="city" value="${esc(F.city)}" placeholder="예: 파타야"></label></div>
${F.land === OTHER ? `<div class="f2"><label class="f">나라 이름<input name="landName" value="${esc(F.landName)}" required></label><label class="f">시차<select name="diff">${DIFF.map(d => `<option value="${d}"${d === F.diff ? ' selected' : ''}>${diffTxt(d)}</option>`).join('')}</select></label></div>` : ''}
<div class="f2"><label class="f">떠나는 날<input type="date" name="from" data-c="from" value="${F.from}" required></label><label class="f">돌아오는 날<input type="date" name="to" value="${F.to}" min="${F.from}" required></label></div>
${F.id && !F.wayOpen ? `<div class="one"><span class="sp"><small>돈 쓰는 방식</small><b>${WAYS.find(w => w[0] === F.way)[1]}</b></span><button type="button" class="mini" data-a="wayopen">바꾸기</button></div>` : `<h2 class="sec">돈은 어떻게 쓰나요?</h2><div class="ways">${WAYS.map(([k, t, u]) => `<label><input type="radio" name="way" value="${k}" data-c="way"${k === F.way ? ' checked' : ''}><span class="sp"><b>${t}</b><small>${u}</small></span></label>`).join('')}</div>`}
${F.way === 'solo' && sel.length === 1 ? `<h2 class="sec">가는 사람</h2>${one(sel[0])}` : `<h2 class="sec">${F.way === 'solo' ? '내 이름만 남겨 주세요' : '함께 가는 사람'}${sel.length ? ` ${sel.length}명` : ''}</h2>
${sel.map(p => `${one(p)}${F.way === 'homes' ? homeRow(p) : ''}`).join('') || '<p class="sub" style="padding:6px 0">아직 없습니다.</p>'}
${rest.length ? `<p class="f">전에 함께 간 사람</p><div class="chips">${rest.map(p => `<button type="button" data-a="pin" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>` : ''}
<button type="button" class="btn" style="margin-top:16px" data-a="pick">${I('tel')}폰 연락처에서 고르기</button>
<div class="btns"><button type="button" class="btn" data-a="paste">카톡 글 붙여 넣기</button><button type="button" class="btn" data-a="person">직접 적기</button></div>`}
<button class="btn p" style="margin-top:30px">${F.id ? '저장' : '여행 만들기'}</button></form>${F.id ? `<button class="btn r" style="margin-top:6px" data-a="tdel">여행 지우기</button>` : ''}`;
}
const one = p => `<button type="button" class="li" data-a="person" data-id="${p.id}"><span class="sp"><b>${esc(p.name)}</b><small class="num">${esc(p.phone === '예시' ? '예시 번호' : p.phone || '전화번호 없음')}</small></span><span class="ed">고치기</span></button>`;
const homeRow = p => { const m = F.sel.find(x => x.id === p.id), n = Math.min(8, Math.max(2, F.sel.length)); return `<div class="f2 hm"><select name="home_${p.id}" aria-label="${esc(p.name)} 어느 집">${Array.from({ length: n }, (_, i) => `<option value="${i + 1}"${(m.home || 1) === i + 1 ? ' selected' : ''}>${i + 1}번 집</option>`).join('')}</select><select name="w_${p.id}" aria-label="${esc(p.name)} 몫">${[[1, '한 사람 몫'], [0.5, '절반만'], [0, '안 냄']].map(([v, t]) => `<option value="${v}"${(m.w ?? 1) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`; };
function take(list, r) {
  if (!list.length) { toast('이름이나 전화번호를 찾지 못했습니다'); return; }
  grab(); let n = 0;
  list.forEach(c => { const p = D.mergePerson(F.people, c, uid); if (!F.sel.some(m => m.id === p.id)) { F.sel.push({ id: p.id, ticket: '' }); n++; } });
  closeSheet(); r(1); toast(n ? `${n}명을 넣었습니다` : '이미 들어 있는 사람입니다');
}
const byFile = () => sheet(`<h3>연락처 파일로 넣기</h3><p>이 브라우저에서는 연락처를 바로 열 수 없습니다.</p><ol class="ask"><li>폰의 연락처 앱에서 사람을 엽니다.</li><li>[공유]를 눌러 파일로 저장합니다.</li><li>아래에서 그 파일을 고릅니다.</li></ol><label class="btn p" style="margin-top:16px">연락처 파일 고르기<input type="file" data-c="vcf" accept=".vcf,text/vcard,text/x-vcard" multiple class="hid"></label><p class="tip">갤럭시는 크롬에서 열면 연락처가 바로 나옵니다.</p>`);
// 달력: 여행 날만 누를 수 있고, 골프와 비행기가 있는 날을 적어 준다. 누르면 날짜 줄의 그날을 누른 것과 같다
function calendar() {
  const { from, to, tz } = S.trip, td = T.dayOf(T.now(), tz), sel = $('.days [aria-pressed=true]')?.dataset.d, ms = []; for (let d = from.slice(0, 8) + '01'; d <= to; d = T.addDay(d, 32).slice(0, 8) + '01') ms.push(d);
  const what = d => { const a = S.items.filter(i => i.date === d); return a.some(i => i.type === 'golf') ? '골프' : a.some(i => i.type === 'flight') ? '항공' : ''; };
  const cell = d => { const n = T.dnum(d), w = T.wday(d), c = w === '토' ? 'sat' : w === '일' ? 'sun' : ''; if (d < from || d > to) return `<span class="off num">${n}</span>`; const k = what(d); return `<button class="${c}${d === td ? ' td' : ''}" data-a="calgo" data-d="${d}" aria-pressed="${d === sel}" aria-label="${T.mnum(d)}월 ${n}일 ${w}요일${d === td ? ', 오늘' : ''}${k ? ', ' + k : ''}"><b class="num">${n}</b><small>${k}</small></button>`; };
  sheet(ms.map(m => { const a = []; for (let d = m; d.slice(0, 7) === m.slice(0, 7); d = T.addDay(d, 1)) a.push(d); return `<h3>${m.slice(0, 4)}년 ${T.mnum(m)}월</h3><div class="cal">${[...'일월화수목금토'].map(w => `<i class="${w === '토' ? 'sat' : w === '일' ? 'sun' : ''}">${w}</i>`).join('')}${'<span></span>'.repeat(new Date(m + 'T00:00Z').getUTCDay())}${a.map(cell).join('')}</div>`; }).join('') + (td >= from && td <= to && td !== sel ? `<button class="btn p" style="margin-top:16px" data-a="calgo" data-d="${td}">오늘로 가기</button>` : ''));
}
export const acts = {
  cal: calendar, calgo: b => { const d = b.dataset.d; closeSheet(); $(`.days [data-d="${d}"]`)?.click(); },
  // 일정 화면 맨 위 여행 이름: 다른 여행으로 바로 바꾸기
  tpick: () => { const t = T.now(); sheet('<h3>어느 여행을 볼까요?</h3>' + ['now', 'next', 'past'].flatMap(k => G.trips.filter(x => canSee(x) && D.status(x, t) === k).sort((a, b) => (a.from < b.from ? -1 : 1) * (k === 'past' ? -1 : 1))).map(x => `<button class="li" data-a="topen" data-id="${x.id}"${x.id === S.trip.id ? ' aria-current="true"' : ''}><span class="sp">${tag(x)} <b>${esc(x.name)}</b><small class="num">${span(x)}</small></span>${x.id === S.trip.id ? I('ok') : ''}</button>`).join('') + (isChief() ? '<button class="btn" style="margin-top:16px" data-a="tlist">여행 목록, 새 여행</button>' : '')); },
  tlist: () => go('#trips'),
  topen: once(async (b, r) => { try { hush(); await openTrip(b.dataset.id); if (sheetOpen()) { closeSheet(); r(false); scrollTo(0, 0); toast(`여행을 바꿨습니다: ${S.trip.name}`); } else location.hash = '#plan'; } catch { toast('여행을 열지 못했습니다. 다시 눌러 주세요.'); } }),
  tedit: once(async (b, r) => { try { hush(); await openTrip(b.dataset.id); } catch { toast('여행을 열지 못했습니다. 다시 눌러 주세요.'); return; } if (D.locked(S.trip, T.now())) { r(1); lockSheet(); } else location.hash = '#trip/edit'; }),
  unlock: async (b, r) => { if (await setOpen(true)) { closeSheet(); r(1); toast('이제 고칠 수 있습니다'); } },
  relock: async (b, r) => { if (await setOpen(false)) { r(1); toast('잠갔습니다'); } },
  wayopen: (b, r) => { grab(); F.wayOpen = true; r(1); },
  pin: (b, r) => { grab(); F.sel.push({ id: b.dataset.id, ticket: '' }); r(1); },
  pick: async (b, r) => {
    if (!navigator.contacts?.select) return void byFile();
    let a; try { a = await navigator.contacts.select(['name', 'tel'], { multiple: true }); } catch { return void byFile(); }
    if (a.length) take(D.fromPicker(a), r);
  },
  paste: () => sheet('<h3>카톡 글 붙여 넣기</h3><p class="sub">이름과 전화번호가 있는 글을 붙여 넣으세요. 여러 명도 됩니다.</p><form data-f="paste"><label class="f">이름과 전화번호<textarea name="t" rows="5" required placeholder="회원5 010-0000-0000"></textarea></label><button class="btn p" style="margin-top:14px">넣기</button></form>'),
  person: b => { const p = F.people.find(x => x.id === b.dataset.id) || {}; sheet(`<h3>${p.id ? '정보 고치기' : '직접 적기'}</h3><form data-f="person" data-id="${p.id || ''}" autocomplete="off"><label class="f">이름<input name="name" value="${esc(p.name)}" required maxlength="20"></label><label class="f">전화번호<input name="phone" type="${p.phone === '예시' ? 'text' : 'tel'}" value="${esc(p.phone)}"></label><label class="f">여권의 영문 이름<input name="en" value="${esc(p.en)}" autocapitalize="characters" placeholder="비워도 됩니다"></label><p class="tip">항공사에 급히 전화할 때 불러 줄 이름입니다.</p><button class="btn p" style="margin-top:14px">확인</button></form>${p.id ? `<button class="btn r" data-a="pout" data-id="${p.id}">이번 여행에서 빼기</button>` : ''}`); },
  pout: (b, r) => { grab(); F.sel = F.sel.filter(m => m.id !== b.dataset.id); closeSheet(); r(1); },
  tdel: () => G.trips.length < 2 ? toast('여행이 하나뿐이라 지울 수 없습니다') : sheet(`<h3>이 여행을 지울까요?</h3><p><b>${esc(S.trip.name)}</b></p><p>일정 ${S.items.length}개와 바우처, 기록이 모두 지워지고 되돌릴 수 없습니다. 사람과 전화번호는 남습니다.</p><button class="btn r" style="margin-top:14px" data-a="tdelok">여행 지우기</button>`),
  tdelok: once(async () => { try { await dropTrip(S.trip.id); await openTrip(D.pickTrip(G.trips, '', T.now()).id); F = null; go('#trips'); toast('여행을 지웠습니다'); } catch { toast('지우지 못했습니다. 다시 눌러 주세요.'); } })
};
async function setOpen(on) { try { await saveTrip({ ...S.trip, open: on }, G.people); return true; } catch { toast('저장하지 못했습니다. 다시 눌러 주세요.'); return false; } }
export const lockSheet = () => sheet('<h3>지난 여행이라 잠겨 있습니다</h3><p>실수로 바뀌지 않게 보기만 됩니다. 고칠 것이 있으면 잠금을 풀어 주세요.</p><button class="btn p" style="margin-top:14px" data-a="unlock">잠금 풀기</button>');
export const forms = {
  paste: (f, r) => take(D.fromText(f.t.value), r),
  person: (f, r) => {
    grab(); const c = { name: f.name.value.trim(), phone: D.phone(f.phone.value), en: f.en.value.trim().toUpperCase() }, id = f.dataset.id; if (!c.name) return;
    const p = id ? F.people.find(x => x.id === id) : D.mergePerson(F.people, c, uid);
    if (id) Object.assign(p, c); else { if (c.en) p.en = c.en; if (!F.sel.some(m => m.id === p.id)) F.sel.push({ id: p.id, ticket: '' }); }
    closeSheet(); r(1);
  },
  trip: once(async f => {
    grab(); const x = F, way = x.way === 'solo' ? 'home' : x.way, land = x.land === OTHER ? x.landName : x.land, old = x.id ? G.trips.find(t => t.id === x.id) : null;
    if (x.to < x.from) return void toast('돌아오는 날이 떠나는 날보다 빠릅니다');
    if ((Date.parse(x.to) - Date.parse(x.from)) / 864e5 > 60) return void toast('여행은 60일까지 만들 수 있습니다');
    if (x.way === 'solo' && x.sel.length > 1) return void toast('혼자 가는 여행입니다. 내 이름만 남기고 나머지는 빼 주세요');
    if (!x.sel.length) return void toast('함께 가는 사람을 한 명 이상 넣어 주세요');
    if (x.way === 'homes' && new Set(x.sel.map(m => m.home || 1)).size < 2) return void toast('집이 하나뿐입니다. 사람마다 몇 번 집인지 골라 주세요');
    if (old) { const out = S.items.filter(i => i.date < x.from || i.date > x.to).length; if (out) return void toast(`바꾼 날짜 밖에 일정 ${out}개가 있습니다. 먼저 옮기거나 지워 주세요.`); }
    if (old) {
      const gone = old.members.find(m => !x.sel.some(y => y.id === m.id) && (S.spends.some(s => s.payer === m.id || (s.parts || []).includes(m.id)) || S.moves.some(v => v.who === m.id)));
      if (gone) return void toast(`${x.people.find(p => p.id === gone.id)?.name || '뺀 사람'} 님은 회비나 쓴 돈 기록이 있어 뺄 수 없습니다`);
      if (old.country !== land && (S.spends.length || S.moves.length)) return void toast('적어 둔 돈이 있어 나라를 바꿀 수 없습니다');
      if ((old.way || 'club') !== way && (S.spends.length || S.moves.length)) return void toast('적어 둔 돈이 있어 돈 쓰는 방식을 바꿀 수 없습니다');
    }
    const tz = x.land === OTHER ? diffTz(x.diff) : LANDS[x.land][0], base = old || { id: 't' + uid(), homeTz: 'Asia/Seoul', homeAirport: 'ICN', homeName: '인천', airport: '', airportName: '', back: '', left: {} };
    const tr = { ...base, name: x.name || `${x.from.slice(0, 4)} ${land}`, country: land, city: x.city, from: x.from, to: x.to, tz, cur: x.land === OTHER ? '' : LANDS[x.land][1], way, members: x.way === 'homes' ? x.sel.map(m => ({ ...m, home: m.home || 1, w: m.w ?? 1 })) : x.sel, left: Object.fromEntries(Object.entries(base.left).filter(([k]) => x.sel.some(m => m.id === k))) };
    if (old && old.country !== land) Object.assign(tr, { airport: '', airportName: '' });
    if (!old && D.status(tr, T.now()) === 'past') tr.open = true; // 지난 여행을 새로 적어 넣는 중
    try {
      let data = null;
      if (!old) { const from = G.trips.filter(t => t.country === land).sort((a, b) => a.to > b.to ? -1 : 1)[0]; data = { ...D.empty(), contacts: freshTel(tr, from ? await readTrip(from.id, 'contacts') : []) }; }
      else if (old.country !== tr.country || (old.city || '') !== (tr.city || '') || old.name !== tr.name) { const cs = await readTrip(old.id, 'contacts'), c = moveTel(old, tr, structuredClone(cs)); if (JSON.stringify(c) !== JSON.stringify(cs)) data = { contacts: c }; }
      const was = new Map(x.was.map(p => [p.id, JSON.stringify(p)])), mine = new Map(x.people.filter(p => JSON.stringify(p) !== was.get(p.id)).map(p => [p.id, p])), ppl = [...G.people.map(p => mine.get(p.id) || p), ...[...mine.values()].filter(p => !G.people.some(q => q.id === p.id))];
      tr.members = tr.members.map(m => { const o = old?.members.find(y => y.id === m.id); return o ? { ...m, ticket: o.ticket } : m; });
      await saveTrip(tr, ppl, data); await openTrip(tr.id); F = null; location.replace('#plan');
      toast(old ? '저장했습니다' : '여행을 만들었습니다');
    } catch (e) { console.error(e); toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); }
  })
};
export const changes = {
  land: (el, r) => { grab(); r(1); $('[name=land]').focus(); },
  way: (el, r) => { const v = el.value; grab(); const me = myself(); if (v === 'solo') { if (me && !F.id) { F.kept = F.sel; F.sel = [{ id: me, ticket: '' }]; } } else if (F.kept) { F.sel = F.kept; F.kept = null; } r(1); $(`[name=way][value=${v}]`).focus(); },
  from: el => { const to = $('[name=to]'); to.min = el.value; if (!to.value || to.value < el.value) to.value = el.value; },
  vcf: async (el, r) => { try { take((await Promise.all([...el.files].map(f => f.text()))).flatMap(D.fromVcf), r); } catch { toast('파일을 읽지 못했습니다'); } }
};
