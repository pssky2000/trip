// 급할 때: 어디에 먼저 연락할지
import { S, save, members } from './store.js';
import { isMember, meId } from './me.js';
import * as T from './time.js';
import * as P from './plan.js';
import { ofAir, fromVoucher } from './sosrule.js';
import { I, esc, sheet, closeSheet, toast, telAttr, out } from './ui.js';
const by = (role, f = () => 1) => S.contacts.filter(c => c.role === role && f(c));
const open = c => P.isOpen(c, T.now(), T.dayOf, T.clockOf);
const tel = c => { const o = open(c); return `<a class="tel${o ? '' : ' off'}" ${telAttr(c.phone)}><span class="sp"><b>${esc(c.name)}</b><small>${o ? '' : '지금은 문 닫은 시간입니다. '}${esc(c.phone === '예시' ? '예시 번호' : c.phone)}${c.note ? ', ' + esc(c.note) : ''}</small></span><span>${I('tel')}</span></a>`; };
const back = (h, t) => `<a class="back" href="${h}">${I('l')}${t}</a>`;
const step = (n, t, body, k0, r) => { const k = isMember() && !r?.done?.[k0] ? '' : k0, d = k && r?.done?.[k]; return `<section class="st${d ? ' done' : ''}"><i>${d ? I('ok') : n}</i><div class="sp"><h3>${t}</h3>${body}${k ? (d ? `<p class="res">${esc(d.text || '했음')} <span class="sm num">${T.clockOf(d.at, S.trip.tz)}</span></p>${isMember() ? '' : `<button class="more" style="justify-content:flex-start" data-a="did" data-k="${k}">결과 고치기</button>`}` : `<button class="btn" style="margin-top:10px" data-a="did" data-k="${k}">했음</button>`) : ''}</div></section>`; };

let who = '', when = '';
const key = () => who, rec = () => S.sos[key()] || { done: {} };
export function render(v, sub) {
  if (sub === 'sick') return void (v.innerHTML = back('#sos', '급할 때') + `<h1>아프거나 사고가 났어요</h1>` + step(1, '급하면 여기부터', `<p class="sub">숙소나 골프장 직원에게 부탁하면 더 빠릅니다.</p>` + tels(by('help'))) + step(2, '여행자 보험사', '<p class="sub">갈 수 있는 병원과 병원비 내는 방법을 물어보세요.</p>' + tels(safe())) + step(3, '우리끼리 해결하기 어려우면', tels(by('embassy'))) + step(4, '서류 받아 두기', '<p class="sub">진단서, 영수증, 경찰 신고서를 받아 사진으로 남기세요. 보험금을 받을 때 씁니다.</p>'));
  if (sub === 'pass') return void (v.innerHTML = back('#sos', '급할 때') + `<h1>여권을 잃어버렸어요</h1>` + step(1, '경찰에 분실 신고', '<p class="sub">신고서를 꼭 받아 두세요.</p>' + tels(by('help', c => /경찰/.test(c.name + (c.note || ''))))) + step(2, '대사관 영사과', '<p class="sub">긴급 여권 준비물과 여는 시간을 물어보세요.</p>' + tels(by('embassy'))) + step(3, '비행기 시간이 가까우면 항공사', tels(ourAir())));
  if (sub === 'home') return home(v);
  const w = (h, i, t, s) => `<a class="what" href="#sos/${h}">${I(i)}<span class="sp"><b>${t}</b><span class="sub">${s}</span></span><svg class="i r" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></a>`;
  v.innerHTML = back('#plan', '일정') + '<h1>무슨 일인가요?</h1>' + w('home', 'air', '먼저 돌아가야 해요', '항공사에 먼저 연락합니다') + w('sick', 'med', '아프거나 사고가 났어요', '구급차, 경찰, 보험사') + w('pass', 'pass', '여권을 잃어버렸어요', '경찰과 대사관');
}
const tels = a => a.map(tel).join('') || '<p class="sub sm" style="margin-top:6px">연락처가 아직 없습니다.</p>';
const flight = () => S.vouchers.find(x => x.id === S.trip.back);
// 연락처에 없으면 바우처에 적어 둔 전화
const safe = () => { const a = by('insurance'); return a.length ? a : fromVoucher(S.vouchers.filter(v => v.kind === 'safe')); };
// 산 곳이 여행사면 여행사, 항공사면 그 항공사. 외국 항공사는 한국지사 먼저, 문 닫은 시간이면 열려 있는 곳을 위로
function ourAir() {
  const f = flight(), air = S.vouchers.filter(v => v.kind === 'flight'); if (!f) { const a = [...by('agency'), ...by('airline')]; return a.length ? a : fromVoucher(air); }
  const vs = [f, ...air.filter(v => v !== f && v.boughtFrom === f.boughtFrom && v.airline === f.airline)];
  if (f.boughtFrom === 'agency') { const a = by('agency'); if (a.length) return a; const b = fromVoucher(vs); if (b.length) return b; }
  const a = by('airline', c => ofAir(c, f)).sort((a, b) => open(b) - open(a) || !!b.branch - !!a.branch); return a.length ? a : fromVoucher(vs);
}
function home(v) {
  const tr = S.trip, td = T.dayOf(T.now(), tr.tz), f = flight(), it = f && S.items.filter(i => i.v === f.id && !i.home)[0], who4 = members();
  if (!who && isMember()) who = meId();
  if (!when || when < td) when = S.trip.left[who] || td;
  const top = back('#sos', '급할 때') + '<h1>먼저 돌아가야 해요</h1><p class="f">누가 돌아가나요?</p><div class="chips">' + who4.map(m => `<button data-a="who" data-m="${m.id}" aria-pressed="${m.id === who}">${esc(m.name)}</button>`).join('') + '</div><p class="f">언제 떠나나요?</p><div class="chips">' + [['오늘', td], ['내일', T.addDay(td, 1)], ['모레', T.addDay(td, 2)]].filter(x => !it || x[1] === td || x[1] < it.date).map(x => `<button data-a="when" data-d="${x[1]}" aria-pressed="${x[1] === when}">${x[0]} ${T.dnum(x[1])}일</button>`).join('') + '</div>';
  const m = who4.find(x => x.id === who), other = isMember() && who !== meId();
  if (!m) { v.innerHTML = top + '<p class="blank">이름을 고르면 연락할 순서가 나옵니다.</p>'; return; }
  const r = rec(), air = ourAir(), etc = f ? by('airline', c => !ofAir(c, f)) : [], left = tr.left[who];
  v.innerHTML = top + `<div class="idc"><span class="sub sm">전화할 때 불러 줄 것</span><b>${esc(other ? m.name : m.en || m.name)}</b><span class="num">${other ? '예약번호는 본인이나 총무 폰에서 보입니다' : `예약번호 ${esc(m.ticket || '아직 없음')}`}<br>${esc(f ? f.title : '항공권을 아직 넣지 않았습니다')}${it ? `, ${T.dnum(it.date)}일 ${it.time} ${esc(tr.airportName)} 출발` : ''}</span></div>`
    + step(1, esc(!f ? '항공권을 산 곳' : f.boughtFrom === 'agency' ? '항공권을 산 여행사' : f.airline), tels(air) + `<ul class="ask"><li>${T.dnum(when)}일로 앞당길 자리가 있나요?</li><li>더 낼 돈은 얼마인가요?</li><li>안 타면 얼마를 돌려받나요?</li></ul>`, 'air', r)
    + step(2, '자리가 없으면 다른 항공편', (tr.airport ? `<p class="sub">${esc(tr.airportName)}에서 ${esc(tr.homeName)}, ${T.mnum(when)}월 ${T.dnum(when)}일, 1명 편도로 찾습니다. 새 표를 산 뒤 원래 표는 출발 전에 취소하세요.</p>` : '<p class="sub">구글 항공권 검색에서 출발 공항과 날짜를 골라 주세요. 새 표를 산 뒤 원래 표는 출발 전에 취소하세요.</p>') + `<a class="btn p" style="margin-top:10px" ${out(tr.airport ? P.flightUrl(tr.airport, tr.homeAirport, when) : 'https://www.google.com/travel/flights?hl=ko&curr=KRW')}>귀국편 찾기</a>` + etc.map(tel).join(''), 'other', r)
    + step(3, '공항 가는 차', '<p class="sub">비행기 출발 3시간 전에 도착하면 안전합니다.</p>' + tels(by('car')), 'car', r)
    + step(4, '골프와 숙소', '<p class="sub">남은 날 인원을 줄이고, 돌려받을 돈이 있는지 물어보세요.</p>' + tels([...by('agency'), ...by('hotel')]), 'book', r)
    + step(5, '여행자 보험사', '<p class="sub">보상이 되는지, 어떤 서류가 필요한지 물어보세요.</p>' + tels(safe()), 'ins', r)
    + `<div style="padding:22px 0">${isMember() ? (left ? `<p class="res">${T.dnum(left)}일에 돌아가는 것으로 정했습니다.</p>` : '<p class="sub">귀국이 정해지면 총무에게 알려 주세요.</p>') : left ? `<p class="res">${esc(m.name)} 님은 ${T.dnum(left)}일에 돌아가는 것으로 정했습니다.</p><button class="btn" style="margin-top:10px" data-a="leave">취소하기</button>` : `<p>귀국이 정해지면 눌러 주세요. 그 뒤에 쓴 돈은 남은 사람끼리 나눕니다.</p><button class="btn p" style="margin-top:10px" data-a="leave">${esc(m.name)} 님 ${T.dnum(when)}일 귀국으로 정하기</button>`}</div>`;
}
async function keep(...k) { try { await save(...k); return true; } catch { toast('저장하지 못했습니다. 다시 눌러 주세요.'); return false; } }
export const acts = {
  who: (b, r) => { who = b.dataset.m; when = S.trip.left[who] || when; r(1); }, when: (b, r) => { when = b.dataset.d; r(1); },
  did: b => { const k = b.dataset.k, d = rec().done[k]; sheet(`<h3>어떻게 되었나요?</h3><form data-f="did" data-k="${k}"><label class="f">결과<textarea name="t" rows="3" placeholder="예: 내일 자리 있음, 추가 15만 원">${esc(d?.text)}</textarea></label><button class="btn p" style="margin-top:14px">저장</button></form>${d ? `<button class="btn r" data-a="undid" data-k="${k}">안 한 것으로 돌리기</button>` : ''}`); },
  undid: async (b, r) => { delete S.sos[key()].done[b.dataset.k]; await keep('sos'); closeSheet(); r(1); },
  leave: async (b, r) => { const l = S.trip.left; if (l[who]) delete l[who]; else l[who] = when; if (await keep('trip')) r(1); }
};
export const forms = { did: async (f, r) => { const o = S.sos[key()] || (S.sos[key()] = { done: {} }); o.done[f.dataset.k] = { text: f.t.value.trim(), at: T.now() }; if (await keep('sos')) { closeSheet(); r(1); } } };
