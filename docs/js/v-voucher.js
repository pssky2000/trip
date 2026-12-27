// 바우처: 그날 쓰는 것 모두, 다음에 쓸 것 하나는 크게. 확인서 보기, 넣기, 고치기
import { S, change, save, members, uid, addDoc, doc } from './store.js';
import * as T from './time.js';
import * as P from './plan.js';
import * as V from './voucher.js';
import { status, locked } from './data.js';
import { isMember, isChief, meId } from './me.js';
import { bar, dayBar } from './v-trips.js';
import { openFile, fakeDoc } from './doc.js';
import { notice } from './v-mail.js';
import { memoHtml } from './memo.js';
import { I, $, esc, sheet, closeSheet, sheetOpen, toast, go, telAttr, out } from './ui.js';
let day = null, of = '';
const today = () => T.dayOf(T.now(), S.trip.tz), lock = () => isMember() || locked(S.trip, T.now()), find = id => S.vouchers.find(v => v.id === id);
const md = d => `${T.mnum(d)}월 ${T.dnum(d)}일`, pic0 = k => `<img class="vi" src="img/v/${V.KINDS.some(x => x[0] === k) ? k : 'etc'}.svg" alt="">`;
export { pic0 as pic }; const pic = pic0;
const spanTxt = v => { const s = V.span(v, S.items); return !s ? '' : s[0] === s[1] ? `${md(s[0])} ${T.wday(s[0])}` : `${md(s[0])}부터 ${T.mnum(s[0]) === T.mnum(s[1]) ? '' : T.mnum(s[1]) + '월 '}${T.dnum(s[1])}일${v.kind === 'hotel' ? `, ${Math.round((Date.parse(s[1]) - Date.parse(s[0])) / 864e5)}박` : ''}`; };
// 회원에게는 함께 쓰는 확인서와 자기 것만, 낸 돈은 감춘다. 항공권 번호도 자기 것
// 회원에게는 자기 것과 함께 쓰는 것만. 예약 글(금액과 남의 이름이 있을 수 있다)과 주인을 안 고른 항공권은 총무만 본다(서버 view_와 같은 규칙)
const filesOf = v => (v.files || []).filter(f => !isMember() || (!f.text && (f.who === meId() || f.who === 'all' || (!f.who && v.kind !== 'flight')))), noOf = v => isMember() && v.kind === 'flight' ? members().find(m => m.id === meId())?.ticket || (members().some(m => m.ticket && m.ticket === v.no) ? '' : v.no) : v.no;
const no = v => filesOf(v).length || locked(S.trip, T.now()) ? '' : '<em class="nof">확인서 없음</em>';
const line = (v, sub, right = '', past) => `<button class="ln${past ? ' past' : ''}" data-a="${filesOf(v).length ? 'vdoc' : 'voucher'}" data-id="${v.id}">${pic(v.kind)}<span class="sp"><b>${esc(v.title)}</b><small>${esc(sub)}</small>${no(v)}</span>${right ? `<span class="tm num" style="width:auto">${esc(right)}</span>` : ''}</button>`;
const spot = v => V.linked(v, S.items).find(i => i.place && !(v.kind === 'car')) || (['hotel', 'golf'].includes(v.kind) ? { place: v.title } : null);
const phone = (v, it) => v.phone || it?.phone || V.linked(v, S.items).find(i => i.phone)?.phone || '';

export function render(v, sub) {
  if (sub === 'all') return all(v);
  if (of !== S.trip.id) { of = S.trip.id; day = null; }
  const td = today(), ds = []; for (let d = S.trip.from; d <= S.trip.to; d = T.addDay(d, 1)) ds.push(d);
  if (!day || !ds.includes(day)) day = ds.includes(td) ? td : ds[0];
  const isT = day === td, u = V.dayUse(S.vouchers, S.items, S.trip, day, isT ? T.now() : 0), m = u.main, L = lock(), old = status(S.trip, T.now()) === 'past';
  const safe = S.vouchers.filter(x => x.kind === 'safe'), loose = S.vouchers.filter(x => x.kind !== 'safe' && !V.span(x, S.items)), cut = old || isMember() ? [] : V.soonCancel(S.vouchers, td);
  v.innerHTML = `<div class="wide"><div class="c1">${bar()}<h1 class="dt1">바우처</h1>${notice()}${cut.map(x => `<button class="cut" data-a="voucher" data-id="${x.id}"><span class="sp"><b>${esc(x.title)}</b> 취소는 ${x.cancel === td ? '오늘' : md(x.cancel)}까지</span>${I('r')}</button>`).join('')}
${dayBar(ds, day, td, 'vday')}
${m ? ticket(m) : `<div class="none"><b>${S.vouchers.length ? `${isT ? '오늘' : '이날'} ${u.all.length ? '쓸 바우처는 다 썼습니다' : '쓸 바우처가 없습니다'}` : '아직 바우처가 없습니다'}</b>${L ? '' : '<button class="btn" data-a="vnew">예약·바우처 넣기</button>'}</div>`}</div>
<div class="c2">${u.rest.length ? `<h2 class="sec">${isT ? '오늘' : '이날'} 함께 쓰는 것</h2>${u.rest.map(x => line(x.v, x.past ? x.what + ', 지남' : x.what, x.night ? '밤' : x.time, x.past)).join('')}` : ''}
<h2 class="sec">여행 전체</h2>${safe.map(x => line(x, [spanTxt(x), noOf(x)].filter(Boolean).join(', ') || '여행자 보험')).join('') || `<${L ? 'div' : 'button data-a="vhand" data-k="safe"'} class="ln">${pic('safe')}<span class="sp"><b>여행자 보험</b><small>${isMember() ? '총무가 준비하고 있습니다' : '아직 넣지 않았습니다'}</small></span>${L ? '' : '<span class="ed">넣기</span>'}</${L ? 'div' : 'button'}>`}${loose.map(x => line(x, '쓰는 날을 적지 않았습니다')).join('')}
${S.vouchers.length ? `<a class="more" href="#voucher/all">모든 바우처 보기${I('r')}</a>` : ''}</div></div>`;
  $('.days [aria-pressed=true]', v)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function ticket(m) {
  const v = m.v, has = filesOf(v).length;
  const say = v.kind === 'flight' ? '여권과 함께 보여 주세요' : v.onsite ? `현장에서 낼 돈: ${v.onsite}` : m.item?.memo || (v.kind === 'hotel' && /체크인/.test(m.what) ? '여권과 함께 보여 주세요' : '');
  return `<button class="tick tk" data-a="${has ? 'vdoc' : 'voucher'}" data-id="${v.id}"><span class="t1"><span class="k">${esc(V.kindName(v.kind))}</span><span class="big vt">${esc(v.title)}</span><span class="pl num">${esc([m.time, m.what].filter(Boolean).join(' '))}</span>${say ? `<span class="say">${esc(say)}</span>` : ''}</span><span class="t2 solo"><span>${has ? I('tic') + '누르면 확인서가 보입니다' : lock() ? '누르면 자세히 보입니다' : I('plus') + '확인서를 넣어 주세요'}</span></span></button>`;
}
function all(v) {
  const ord = [...S.vouchers].sort((a, b) => (V.span(a, S.items)?.[0] || '9') < (V.span(b, S.items)?.[0] || '9') ? -1 : 1);
  v.innerHTML = `<a class="back" href="#voucher">${I('l')}바우처</a><h1>모든 바우처</h1>` + (V.KINDS.map(([k, t]) => { const a = ord.filter(x => x.kind === k); return a.length ? `<h2 class="sec">${t}</h2>${a.map(x => line(x, [spanTxt(x), noOf(x)].filter(Boolean).join(', ') || '쓰는 날을 적지 않았습니다')).join('')}` : ''; }).join('') || '<p class="blank">아직 바우처가 없습니다.</p>') + (lock() ? '' : `<button class="btn p" style="margin-top:24px" data-a="vnew">${I('plus')}예약·바우처 넣기</button>`);
}
export function detail(id) {
  const v = find(id); if (!v) return;
  const l = V.linked(v, S.items)[0], sp = spot(v), ph = phone(v), td = today(), r = [['쓰는 날', spanTxt(v)], ['시각', l?.time || v.time], ['낸 돈', isMember() ? '' : v.paid], ['현장에서 낼 돈', v.onsite], ['취소', v.cancel ? `${md(v.cancel)}까지${v.cancel < td ? ' (지남)' : ''}` : ''], ['산 곳', v.kind === 'flight' && v.boughtFrom === 'agency' ? '여행사' : ''], ...(v.rows || []), ['메모', v.memo]].filter(x => x[1]);
  const b = [sp && `<a class="btn" ${out(P.dirUrl(sp, S.trip))}>${I('way')}길찾기</a>`, ph && `<a class="btn" ${telAttr(ph)}>${I('tel')}전화</a>`].filter(Boolean);
  sheet(`<h3>${esc(v.title)}</h3><button class="rno" data-a="vcopy" data-id="${id}"><span class="sp"><small>예약번호</small><b class="num">${esc(noOf(v) || '아직 없음')}</b></span>${noOf(v) ? '<span class="ed">복사</span>' : ''}</button><dl>${r.map(x => `<dt${x[0] === '메모' ? ' class="mt"' : ''}>${esc(x[0])}</dt><dd class="${x[0] === '메모' ? 'mm' : 'num'}">${x[0] === '메모' ? memoHtml(x[1]) : esc(x[1])}</dd>`).join('')}</dl>
${filesOf(v).length ? `<button class="btn p" style="margin-top:16px" data-a="vdoc" data-id="${id}">확인서 보기</button>` : lock() ? '<p class="tip">확인서가 아직 없습니다.</p>' : `<button class="btn p" style="margin-top:16px" data-a="vedit" data-id="${id}">확인서 넣기</button>`}${b.length ? `<div class="btns"${b.length < 2 ? ' style="grid-template-columns:1fr"' : ''}>${b.join('')}</div>` : ''}${lock() ? '' : `<button class="btn" style="margin-top:10px" data-a="vedit" data-id="${id}">${I('pen')}고치기</button><button class="btn r" data-a="vdel" data-id="${id}">바우처 지우기</button>`}`);
}

// ── 확인서 보기: 화면 가득, 두 번 누르면 크게 ──
const fname = f => f.who ? members().find(m => m.id === f.who)?.name || f.name : f.name;
async function viewer(v0, n = 0) {
  const v = { ...v0, files: filesOf(v0) }; if (!v.files.length) return;
  const d = document.createElement('dialog'), urls = [], over = sheetOpen() && !!$('#sheet .rno'); let more = false; // 자세히 창에서 열었으면 [자세히]는 필요 없다
  d.className = 'paper'; d.setAttribute('aria-label', '확인서');
  const show = async k => {
    n = k; const f = v.files[k];
    d.innerHTML = `<header><b class="sp">${esc(v.title)}</b>${over ? '' : '<button data-x="more">자세히</button>'}<button data-x>닫기</button></header>${v.files.length > 1 ? `<div class="chips tabs">${v.files.map((x, i) => `<button data-n="${i}" aria-pressed="${i === k}">${esc(fname(x))}</button>`).join('')}</div>` : ''}<div class="pages"><p class="blank">여는 중입니다</p></div>`;
    const box = $('.pages', d), a = [];
    try { if (f.text) { box.innerHTML = `<p class="mtext page">${esc(f.text)}</p>`; return; } if (f.fake) a.push(await fakeDoc(v, f.who && fname(f))); else for (let i = 0; i < f.pages; i++) { const b = await doc(f.id, i); if (b) a.push(b); } } catch (e) { console.error(e); }
    if (n !== k || !d.isConnected) return;
    box.innerHTML = a.length ? '' : '<p class="blank">파일을 열지 못했습니다. [고치기]에서 다시 넣어 주세요.</p>';
    a.forEach((b, i) => { const u = URL.createObjectURL(b); urls.push(u); box.append(Object.assign(new Image(), { src: u, alt: `확인서 ${i + 1}쪽` })); });
    if (a.length) box.insertAdjacentHTML('beforeend', '<p class="hint">사진을 누르면 크게 보입니다</p>');
  };
  document.body.append(d); d.showModal(); history.pushState({ ...history.state, paper: 1 }, ''); // 폰의 뒤로 단추로 확인서만 닫는다
  const pop = () => { d.close(); d.remove(); if (more) detail(v.id); }, bye = () => history.back(); addEventListener('popstate', pop, { once: true }); d.addEventListener('cancel', e => { e.preventDefault(); bye(); });
  d.addEventListener('close', () => { removeEventListener('popstate', pop); urls.forEach(u => URL.revokeObjectURL(u)); d.remove(); });
  d.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (x) { more = x.dataset.x === 'more'; return bye(); } const t = e.target.closest('[data-n]'); if (t) return void show(+t.dataset.n);
    if (e.target.tagName === 'IMG') { const box = $('.pages', d), r = e.target.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, on = box.classList.toggle('zoom'), q = e.target.getBoundingClientRect(), o = box.getBoundingClientRect(); if (on) box.scrollLeft += q.left + q.width * fx - (o.left + o.width / 2); box.scrollTop += q.top + q.height * fy - (o.top + o.height / 2); }
  });
  await show(n);
}

// ── 넣기와 고치기 ──
let F = null, seq = 0; // F = {v, read, isNew}
const blank = o => ({ id: '', kind: 'etc', title: '', no: '', from: '', to: '', time: '', phone: '', paid: '', onsite: '', cancel: '', memo: '', files: [], airline: '', boughtFrom: 'airline', ...o });
const pickFile = t => `<label class="btn${F ? '' : ' p'}">${I('pic')}${t}<input type="file" accept="application/pdf,image/*" multiple class="hid" data-c="vfile"></label>`;
function start() { F = null; seq++; sheet(`<h3>예약·바우처 넣기</h3><p class="sub">확인서를 넣으면 예약번호와 날짜를 읽어 미리 채웁니다.</p><div style="margin-top:16px">${pickFile('PDF나 사진 고르기')}</div>${isChief() ? `<button class="btn" style="margin-top:10px" data-a="mailopen">${I('mail')}메일에서 찾아오기</button>` : ''}<div class="btns"><button class="btn" data-a="vpaste">글 붙여 넣기</button><button class="btn" data-a="vhand">직접 적기</button></div>`); }
function grab() { const f = $('#vf'); if (!f || !F) return; ['kind', 'title', 'no', 'from', 'to', 'time', 'phone', 'paid', 'onsite', 'cancel', 'memo', 'airline', 'boughtFrom'].forEach(k => { if (f[k]) F.v[k] = f[k].value.trim(); }); F.v.files.forEach(x => { const s = f['who_' + x.id]; if (s) x.who = s.value; }); if (f.plan) F.plan = f.plan.checked; }
function form() {
  const { v, isNew } = F, k = v.kind, ln = !isNew && V.linked(v, S.items).length, two = ['hotel', 'car', 'safe', 'etc'].includes(k), opt = (a, x) => a.map(([y, t]) => `<option value="${y}"${y === x ? ' selected' : ''}>${esc(t)}</option>`).join('');
  sheet(`<h3>${isNew ? '예약·바우처 넣기' : '바우처 고치기'}</h3>${F.read ? '<p class="readok">읽어서 채웠습니다. 맞는지 봐 주세요.</p>' : ''}<form id="vf" data-f="voucher" autocomplete="off"><div class="cats six">${V.KINDS.map(([x, t]) => `<button type="button" data-a="vkind" data-k="${x}" aria-pressed="${x === k}"><img src="img/v/${x}.svg" alt="">${t}</button>`).join('')}</div><input type="hidden" name="kind" value="${k}">
<label class="f">이름<input name="title" value="${esc(v.title)}" placeholder="${{ flight: '예: 타이항공 TG 659', hotel: '숙소 이름', golf: '골프장 이름', car: '예: 전용 차량', safe: '예: 여행자 보험', etc: '예: 공연 표' }[k]}" maxlength="60" required></label>
<label class="f">예약번호<input name="no" value="${esc(v.no)}" maxlength="40"></label>
${k === 'flight' ? `<div class="f2"><label class="f">항공사<input name="airline" value="${esc(v.airline)}" placeholder="예: 타이항공"></label><label class="f">산 곳<select name="boughtFrom">${opt([['airline', '항공사'], ['agency', '여행사']], v.boughtFrom)}</select></label></div>` : ''}
${ln ? '<p class="tip">쓰는 날과 시각은 [일정]에서 고치면 여기도 함께 바뀝니다.</p>' : `<div class="f2"><label class="f">${{ hotel: '체크인', flight: '출발하는 날', golf: '치는 날' }[k] || '쓰는 날'}<input type="date" name="from" value="${v.from}"></label>${two ? `<label class="f">${k === 'hotel' ? '체크아웃' : '끝나는 날'}<input type="date" name="to" value="${v.to}"></label>` : `<label class="f">시각<input type="time" name="time" value="${v.time}"></label>`}</div>${two && k !== 'safe' ? `<label class="f">시각<input type="time" name="time" value="${v.time}"></label>` : ''}`}
<div class="f2"><label class="f">낸 돈<input name="paid" value="${esc(v.paid)}" placeholder="예: 820,000원"></label><label class="f">현장에서 낼 돈<input name="onsite" value="${esc(v.onsite)}"></label></div>
<div class="f2"><label class="f">취소 마감일<input type="date" name="cancel" value="${v.cancel}"></label><label class="f">전화<input name="phone" type="${v.phone === '예시' ? 'text' : 'tel'}" value="${esc(v.phone)}"></label></div>
<label class="f">메모<textarea name="memo" rows="2">${esc(v.memo)}</textarea></label>
<p class="f">확인서 파일${v.files.length && k === 'flight' ? ' <span>(누구 것인지 고르면 그 사람만 봅니다)</span>' : ''}</p>${v.files.map(x => `<div class="li"><span class="sp"><b class="ell">${esc(x.name)}</b>${x.text ? '<small>총무만 봅니다</small>' : x.fake ? '' : `<small>${x.pages}쪽</small>`}</span>${k === 'flight' && !x.text ? `<select name="who_${x.id}" aria-label="누구 것">${opt([['', '총무만 보기'], ['all', '모두 함께'], ...members().map(m => [m.id, m.name])], x.who || '')}</select>` : ''}<button type="button" class="ed" data-a="vfout" data-id="${x.id}">빼기</button></div>`).join('')}<div style="margin-top:8px">${pickFile(v.files.length ? '파일 더 넣기' : 'PDF나 사진 넣기')}</div>
${isNew && k !== 'safe' ? `<label class="ck"><input type="checkbox" name="plan"${F.plan === false ? '' : ' checked'}><span>일정에도 넣기 <span class="sub sm">날짜와 시각이 있을 때</span></span></label>` : ''}<button class="btn p savebar">저장</button></form>`);
}
// 예약 메일로 채우기. 메일 글도 확인서로 함께 남긴다
export function fromMail(m, r) { F = { v: blank({ files: [...m.files.map(f => ({ id: f.id, name: f.name, pages: 1, who: '', fake: true })), { id: 't' + m.id, name: '예약 메일', who: '', pages: 0, text: `${m.subject}\n${m.from}\n\n${m.text}` }] }), isNew: true, read: true, mail: m.id }; Object.assign(F.v, r); form(); }
async function files(list) {
  const my = ++seq; if (F) grab(); const o = F || { v: blank(), isNew: true }; sheet('<h3>확인서를 여는 중입니다</h3><div class="wait" role="status"><span class="spin"></span><div><b>잠시만 기다려 주세요</b><small>쪽이 많으면 조금 걸립니다</small></div></div>');
  let text = '', bad = 0, more = 0;
  for (const f of list) try { const r = await openFile(f), id = 'd' + uid(); await addDoc(id, r.pages); o.v.files.push({ id, name: f.name, pages: r.pages.length, who: '' }); text += r.text + '\n'; more ||= r.more; } catch (e) { console.error(e); bad++; }
  if (my !== seq || !$('#sheet').open) return; // 그사이 닫았으면 그만둔다(남은 파일은 다음에 켤 때 지운다)
  if (!o.v.files.length && !F) { start(); toast('파일을 열지 못했습니다. 암호가 걸린 PDF이거나 인터넷이 끊겼을 수 있습니다.'); return; }
  F = o; fillIn(text); form(); if (bad) toast(`파일 ${bad}개를 열지 못했습니다`); else if (more) toast('앞의 20쪽까지만 넣었습니다'); else if (!text.trim() && F.isNew) toast('사진의 글씨는 아직 읽지 못합니다. 직접 적어 주세요.');
}
// 빈 칸만 채운다. 이미 적은 것은 그대로
function fillIn(text) { const r = V.readDoc(text, S.trip); let n = 0; for (const k in r) if (k === 'kind' ? F.isNew && !F.v.title : !F.v[k]) { F.v[k] = r[k]; n++; } F.read = n > 1; }
async function commit(fn, msg, r) {
  try { await change(['vouchers', 'items', 'mails'], fn); } catch (e) { console.error(e); toast('저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return false; }
  closeSheet(); r(1); toast(msg, ['되돌리기', 'undo']); return true;
}
export const acts = {
  vday: (b, r) => { day = b.dataset.d; r(false); scrollTo(0, 0); }, voucher: b => detail(b.dataset.id), vdoc: b => viewer(find(b.dataset.id)), vgo: b => { const v = find(b.dataset.id); if (v) filesOf(v).length ? viewer(v) : detail(v.id); }, vnew: start,
  vcopy: async b => { const v = find(b.dataset.id), n = v && noOf(v); if (!n) return void toast('예약번호가 아직 없습니다'); try { await navigator.clipboard.writeText(n); toast('예약번호를 복사했습니다'); } catch { toast(`예약번호 ${n}`); } },
  mailopen: () => go('#mail'),
  vpaste: () => sheet('<h3>글 붙여 넣기</h3><p class="sub">문자, 카톡, 메일에 온 예약 글을 붙여 넣으세요.</p><form data-f="vpaste"><label class="f">예약 글<textarea name="t" rows="7" required></textarea></label><button class="btn p" style="margin-top:14px">읽기</button></form>'),
  vhand: b => { F = { v: blank({ kind: b.dataset.k || 'hotel', title: b.dataset.k === 'safe' ? '여행자 보험' : '' }), isNew: true }; form(); },
  vedit: b => { const v = find(b.dataset.id); if (v) { F = { v: blank(structuredClone(v)), isNew: false }; form(); } },
  vkind: b => { grab(); F.v.kind = b.dataset.k; form(); }, vfout: b => { grab(); F.v.files = F.v.files.filter(x => x.id !== b.dataset.id); form(); },
  vdel: (b, r) => { const v = find(b.dataset.id); commit(() => { S.vouchers = S.vouchers.filter(x => x.id !== v.id); S.items.forEach(i => { if (i.v === v.id) i.v = ''; }); }, `${v.title} 바우처를 지웠습니다`, r); }
};
const ITEM = { flight: ['flight', '비행기 출발'], hotel: ['hotel', '숙소 체크인'], golf: ['golf', '티오프'], car: ['move', '차량 타기'] };
export const forms = {
  vpaste: f => { const t = f.t.value; F = { v: blank({ files: [{ id: 't' + uid(), name: '붙여 넣은 글', who: '', pages: 0, text: t }] }), isNew: true }; fillIn(t); form(); if (!F.read) toast('날짜나 예약번호를 찾지 못했습니다. 직접 적어 주세요.'); },
  voucher: async (f, r) => {
    grab(); const { v, isNew } = F; if (v.to && !v.from) return void toast('시작하는 날을 적어 주세요'); if (v.to && v.to < v.from) return void toast('끝나는 날이 시작하는 날보다 빠릅니다');
    if (['flight', 'golf'].includes(v.kind)) v.to = '';
    if (isNew) v.id = 'v' + uid();
    const it = isNew && F.plan !== false && v.kind !== 'safe' && v.from && v.time && v.from >= S.trip.from && v.from <= S.trip.to, [type, title] = ITEM[v.kind] || ['etc', v.title];
    const ok = await commit(() => { if (F.mail) { const m = S.mails.find(x => x.id === F.mail); if (m) m.done = 'in'; } if (isNew) S.vouchers.push(v); else S.vouchers = S.vouchers.map(x => x.id === v.id ? v : x); if (it) S.items.push({ id: uid(), date: v.from, time: v.time, end: '', type, title, place: ['hotel', 'golf'].includes(v.kind) ? v.title : '', url: '', lat: null, lng: null, memo: v.kind === 'flight' ? v.title : v.onsite || '', phone: v.phone, v: v.id, fixed: ['flight', 'golf'].includes(v.kind), home: v.kind === 'flight' && v.from === S.trip.from }); if (v.from >= S.trip.from && v.from <= S.trip.to) day = v.from; }, isNew ? `${v.title} 바우처를 넣었습니다` : '고쳤습니다', r);
    // 돌아오는 항공권: [급할 때]가 이 표의 항공사로 연락처를 고른다
    if (ok && isNew && v.kind === 'flight' && !S.vouchers.some(x => x.id === S.trip.back) && v.from > S.trip.from) { S.trip.back = v.id; try { await save('trip'); } catch (e) { console.error(e); } }
  }
};
export const changes = { vfile: el => { const a = [...el.files]; el.value = ''; if (a.length) files(a); } };
