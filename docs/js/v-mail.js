// 예약 메일 찾아오기. 앱이 마음대로 넣지 않는다: 보여 주고, 총무가 [넣기]를 눌러야 들어간다
import { S, change, save } from './store.js';
import * as T from './time.js';
import * as R from './mailrule.js';
import { fetchMails } from './mail.js';
import { status, locked } from './data.js';
import { isChief } from './me.js';
import { fromMail, pic } from './v-voucher.js';
import { kindName, span, linked } from './voucher.js';
import { I, esc, sheet, closeSheet, sheetOpen, toast } from './ui.js';
const KEY = 'mail-ok', on = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } }, day = d => `${T.mnum(d)}월 ${T.dnum(d)}일`, G = () => R.groups(S.mails, S.trip, S.vouchers, S.items);
let busy = '', last = {};
async function look() {
  const id = S.trip.id; if (busy === id) return 0; busy = id;
  try { const a = await fetchMails(S.trip, T.now()); if (S.trip.id !== id) return 0; const n = S.mails.length, was = S.mails; S.mails = R.merge(S.mails, a, S.trip, S.vouchers, S.items); last[id] = T.now(); if (S.mails.length !== n) try { await save('mails'); } catch (e) { S.mails = was; throw e; } return S.mails.length - n; } finally { if (busy === id) busy = ''; }
}
// 앱을 켤 때 한 번. 허락한 총무의 지나지 않은 여행만
export async function auto(done) { if (!on() || !isChief() || status(S.trip, T.now()) === 'past') return; try { if (await look()) done(); } catch (e) { console.error(e); } }
// 바우처 화면 맨 위에 보이는 알림
export const notice = () => { if (!isChief() || locked(S.trip, T.now())) return ''; const g = G(), n = g.new.length, c = g.off.length + g.diff.length; return n + c ? `<a class="mailn" href="#mail">${I('mail')}<span class="sp">${n ? `<b>새 예약 ${n}개</b>를 메일에서 찾았습니다` : `<b>바뀐 예약 ${c}개</b>가 있습니다`}</span>${I('r')}</a>` : ''; };
const card = ({ m, r, st, v }) => {
  const was = x => { const s = span(x, S.items), t = ['golf', 'flight', 'etc'].includes(x.kind) ? linked(x, S.items)[0]?.time || x.time : ''; return [s && day(s[0]), t].filter(Boolean).join(' '); };
  const o = S.vouchers.find(x => x.id === v), t = o ? o.title : r.title || m.subject, when = [r.from && day(r.from) + (r.to && r.to !== r.from ? `부터 ${day(r.to)}` : ''), ['golf', 'flight', 'etc'].includes(r.kind) && r.time].filter(Boolean).join(' ');
  return `<section class="mc"><div class="row">${pic(o?.kind || r.kind)}<span class="sp"><b>${esc(t)}</b><small>${esc([kindName(o?.kind || r.kind), when].filter(Boolean).join(', '))}</small></span></div>${st === 'off' ? '<p class="warn">예약이 취소되었다는 메일입니다.</p>' : st === 'diff' ? `<p class="warn">앱에 적힌 것과 다릅니다<br>앱: ${esc(was(o))}</p>` : ''}<p class="sub sm">${esc(m.from)}, ${day(T.dayOf(m.at, S.trip.homeTz))}에 옴 <button class="lnk" data-a="mailsee" data-id="${m.id}">메일 보기</button></p><div class="btns">${st === 'new' ? `<button class="btn p" data-a="mailput" data-id="${m.id}">넣기</button><button class="btn" data-a="mailno" data-id="${m.id}">안 넣기</button>` : `<button class="btn p" data-a="${o ? 'voucher' : 'mailsee'}" data-id="${o ? o.id : m.id}">바우처 보기</button><button class="btn" data-a="mailno" data-id="${m.id}">확인했음</button>`}</div></section>`;
};
export function render(v) {
  const old = status(S.trip, T.now()) === 'past', head = `<a class="back" href="#voucher">${I('l')}바우처</a><h1>예약 메일 찾아오기</h1>`;
  if (old) return void (v.innerHTML = head + '<p class="blank">지난 여행의 메일은 찾지 않습니다.</p>');
  if (!on()) return void (v.innerHTML = head + `<p style="margin-top:12px">구글 메일에 온 항공권, 숙소, 골프, 보험 예약을 찾아 보여 줍니다.</p><ul class="ask"><li>보여 주기만 하고, [넣기]를 눌러야 들어갑니다.</li><li>총무만 씁니다. 회원은 메일을 볼 수 없습니다.</li><li>이 여행 날짜에 맞는 예약만 고릅니다.</li></ul><button class="btn p" style="margin-top:20px" data-a="mailon">예시 메일로 써 보기</button><p class="tip">체험판이라 진짜 메일은 읽지 않습니다. 진짜로 쓸 때는 구글에서 한 번 허락해야 합니다.</p>`);
  const g = G(), sec = (t, a) => a.length ? `<h2 class="sec">${t} ${a.length}개</h2>${a.map(card).join('')}` : '', small = (t, a) => a.length ? `<h2 class="sec">${t} ${a.length}개</h2>${a.map(({ m, v: id }) => `<div class="ln ct"><button class="sp" data-a="${id ? 'voucher' : 'mailsee'}" data-id="${id || m.id}"><b>${esc(m.subject)}</b><small>${esc(m.from)}</small></button>${id ? '' : `<button class="mini" data-a="mailback" data-id="${m.id}">다시 보기</button>`}</div>`).join('')}` : '';
  v.innerHTML = head + (busy === S.trip.id ? '<div class="wait" role="status"><span class="spin"></span><div><b>메일을 찾는 중입니다</b><small>다른 일을 하셔도 됩니다</small></div></div>' : `<div class="row" style="margin-top:8px"><span class="sub sp">${last[S.trip.id] ? `${T.clockOf(last[S.trip.id], S.trip.tz)}에 찾아봄, 예시 메일` : '예시 메일입니다'}</span><button class="mini" data-a="mailgo">다시 찾기</button></div>`)
    + sec('새 예약', g.new) + sec('취소되었거나 바뀐 예약', [...g.off, ...g.diff]) + (g.new.length + g.off.length + g.diff.length || busy ? '' : '<p class="blank">새로 온 예약이 없습니다.</p>') + small('이미 들어 있는 것', g.same) + small('안 넣기로 한 것', g.no) + '<p class="tip" style="margin-top:14px">메일에 없는 예약은 [넣기]의 [예약·바우처]에서 PDF나 글로 넣으세요.</p>';
}
const again = async r => { const p = look(); r(1); try { const n = await p; if (location.hash === '#mail' && !sheetOpen()) r(1); toast(n ? `메일 ${n}개를 찾았습니다` : '새로 온 예약이 없습니다'); } catch (e) { console.error(e); r(1); toast('메일을 찾지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.'); } };
const mark = async (id, d, msg, r) => { try { await change(['mails'], () => { S.mails.find(m => m.id === id).done = d; }); } catch (e) { console.error(e); return void toast('저장하지 못했습니다. 다시 눌러 주세요.'); } if (sheetOpen()) closeSheet(); r(1); toast(msg, ['되돌리기', 'undo']); };
export const acts = {
  mailon: (b, r) => { try { localStorage.setItem(KEY, '1'); } catch {} again(r); }, mailgo: (b, r) => again(r),
  mailno: (b, r) => mark(b.dataset.id, 'no', '치워 두었습니다', r), mailback: (b, r) => mark(b.dataset.id, '', '다시 올렸습니다', r),
  mailsee: b => { const m = S.mails.find(x => x.id === b.dataset.id); sheet(`<h3>${esc(m.subject)}</h3><p class="sub sm">${esc(m.from)}</p><p class="mtext">${esc(m.text)}</p>${m.files.length ? `<p class="tip">붙은 파일: ${esc(m.files.map(f => f.name).join(', '))}</p>` : ''}`); },
  mailput: b => { const m = S.mails.find(x => x.id === b.dataset.id); fromMail(m, R.judge(m, S.trip, S.vouchers, S.items).r); }
};
