// 돈 계산(화면과 떨어진 순수 계산)
// 쓴 돈 spends: {id, date, time, title, place, cat, amt, cur, krw, rate, payer:'pub'|'bank'|사람 id, gift, parts:[], rcp}
//   card = 개인 카드로 냄(혼자·우리 집 여행은 payer가 'card'), krw = 카드로 실제 빠져나간 원화(알 때만), rate = 적을 때의 환율(기록용), parts가 비면 그날 있던 사람 모두
// 드나든 돈 moves: {id, date, kind:'fee', who, krw} 회비   {id, date, kind:'ex', krw, amt, who?} 환전. who가 있으면 그 사람 개인 돈으로 바꿔 공금에 넣은 것(통장은 그대로)
//   {id, date, kind:'in', krw, memo} 이자처럼 통장에 들어온 그 밖의 돈   {id, date, kind:'pay', who, krw | amt, memo} 정산하고 돌려준 돈: krw면 통장, amt면 현금에서   {id:'fin', date, kind:'fin'} 정산을 마친 날
export const CATS = ['식사', '술·음료', '골프', '교통', '마사지', '쇼핑', '팁', '용돈', '숙소·항공', '그 밖'];
const CUR = { THB: ['바트', '฿'], JPY: ['엔', '¥'], VND: ['동', '₫'], PHP: ['페소', '₱'], TWD: ['대만 달러', 'NT$'], CNY: ['위안', '¥'], MYR: ['링깃', 'RM'], SGD: ['싱가포르 달러', 'S$'], USD: ['달러', '$'], KRW: ['원', ''] };
export const unit = c => (CUR[c] || ['현지 돈', ''])[0];
// 숫자와 '원', '฿'와 숫자 사이는 한 칸 띄운다(줄이 갈라지지 않는 빈칸)
export const fm = (n, c) => { const s = Math.abs(n).toLocaleString('ko-KR', { maximumFractionDigits: c === 'KRW' ? 0 : 2 }), u = CUR[c], neg = n < 0 && s !== '0' ? '-' : ''; return neg + (c === 'KRW' ? s + '\u00a0원' : u?.[1] ? u[1] + '\u00a0' + s : s); };
export const num = t => { const s = String(t ?? '').replace(/[,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) ? +s : null; };
const add = (a, k, v) => { a[k] = (a[k] || 0) + v; };
const sum = (a, f) => a.reduce((x, y) => x + f(y), 0);

// 1바트가 몇 원인지: 우리가 환전한 값의 평균. 환전이 없으면 직접 적은 값(trip.rate)
export function rateOf(tr, moves) {
  if (tr.cur === 'KRW') return 1;
  const ex = moves.filter(m => m.kind === 'ex'), a = sum(ex, m => m.amt);
  return a > 0 ? sum(ex, m => m.krw) / a : tr.rate || null;
}
export const krwOf = (s, rate) => s.cur === 'KRW' ? s.amt : s.krw || (rate ? s.amt * rate : 0);
// 현지 돈을 카드로 냈는데 빠져나간 원화를 아직 안 적은 것. 한턱낸 것은 정산에 안 들어가니 뺀다
export const noKrw = spends => spends.filter(s => (s.card || s.payer === 'card') && s.payer !== 'pub' && s.payer !== 'bank' && s.cur !== 'KRW' && !s.krw && !s.gift).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
export const cash = (spends, moves) => sum(moves.filter(m => m.kind === 'ex'), m => m.amt) - sum(moves.filter(m => m.kind === 'pay'), m => m.amt || 0) - sum(spends.filter(s => s.payer === 'pub'), s => s.amt);
export const bank = (spends, moves) => sum(moves, m => m.kind === 'fee' || m.kind === 'in' ? m.krw : m.kind === 'pay' || (m.kind === 'ex' && !m.who) ? -(m.krw || 0) : 0) - sum(spends.filter(s => s.payer === 'bank'), s => s.amt);
// 그날 있던 사람. 먼저 돌아간 사람은 돌아간 다음 날부터 뺀다
export function present(tr, date) { const a = tr.members.filter(m => !tr.left[m.id] || date <= tr.left[m.id]).map(m => m.id); return a.length ? a : tr.members.map(m => m.id); }
export const sharers = (s, tr) => { const p = (s.parts || []).filter(id => tr.members.some(m => m.id === id)); return p.length ? p : present(tr, s.date); };

// 여러 집 여행: 사람마다 집 번호(home)와 몫(w: 1 어른, 0.5 아이, 0 안 냄)
export function homes(tr) { const m = new Map(); tr.members.forEach(x => { const k = x.home || 1; m.has(k) ? m.get(k).push(x.id) : m.set(k, [x.id]); }); return [...m].sort((a, b) => a[0] - b[0]).map(([no, ids]) => ({ no, ids })); }
const weight = (tr, id) => tr.way === 'homes' ? tr.members.find(m => m.id === id)?.w ?? 1 : 1;
// 집끼리 정산: 집마다 더하고, 가장 적은 횟수로 주고받는다
export function settleHomes(tr, s) {
  const rows = homes(tr).map(h => { const a = s.rows.filter(r => h.ids.includes(r.id)), t = k => sum(a, r => r[k]); return { ...h, paid: t('paid'), share: t('share'), get: t('get') }; });
  const up = rows.filter(r => r.get > 0).map(r => ({ no: r.no, a: r.get })).sort((x, y) => y.a - x.a), dn = rows.filter(r => r.get < 0).map(r => ({ no: r.no, a: -r.get })).sort((x, y) => y.a - x.a), pays = [];
  for (let i = 0, j = 0; i < dn.length && j < up.length;) { const a = Math.min(dn[i].a, up[j].a); if (a > 0) pays.push({ from: dn[i].no, to: up[j].no, krw: a }); dn[i].a -= a; up[j].a -= a; if (!dn[i].a) i++; if (!up[j].a) j++; }
  return { rows, pays };
}

// 영수증에서 적은 돈의 번호. 두 폰에서 같은 영수증을 [맞음] 해도 같은 번호라 한 번만 적힌다
export const rcpId = rid => 'e' + rid;
// 정산: 받을 돈 = 낸 회비 + 대신 낸 돈(개인 돈 환전도) + 이자 몫 - 내 몫 - 이미 돌려준 돈. 모두 더하면 남은 공금(통장 + 남은 현금)과 같다
// 회비를 낸 사람. 부부 모임처럼 일부만 냈으면 남은 돈과 이자는 그 사람들 것이다. 아무도 안 냈으면 모두
export const payers = (tr, moves) => { const a = tr.members.filter(m => moves.some(x => x.kind === 'fee' && x.who === m.id && x.krw > 0)).map(m => m.id); return a.length ? a : tr.members.map(m => m.id); };
// sell: 남은 현지 돈을 은행에 팔 때 환율(없으면 살 때 값). 줄어드는 만큼(cut)은 남은 돈의 주인들이 똑같이 나눈다
export function settle(tr, spends, moves, sell) {
  const put = payers(tr, moves), rate = rateOf(tr, moves), fee = {}, paid = {}, share = {}, back = {}, cat = {}, inc = sum(moves.filter(m => m.kind === 'in'), m => m.krw) / (put.length || 1); let total = 0, gift = 0;
  for (const m of moves) { if (m.kind === 'fee') add(fee, m.who, m.krw); if (m.kind === 'ex' && m.who) add(paid, m.who, m.krw); if (m.kind === 'pay') add(back, m.who, m.amt ? m.amt * (rate || 0) : m.krw); }
  for (const s of spends) {
    const w = krwOf(s, rate), own = s.payer !== 'pub' && s.payer !== 'bank';
    if (own && s.gift) { gift += w; continue; } // 한턱낸 돈은 나누지 않는다
    total += w; add(cat, s.cat, w); if (own) add(paid, s.payer, w);
    const p = sharers(s, tr), ws = p.map(id => weight(tr, id)), all = sum(ws, x => x); p.forEach((id, i) => add(share, id, all ? w * ws[i] / all : w / p.length));
  }
  const c = cash(spends, moves), cut = sell && rate && c > 0 ? c * (rate - sell) : 0, left = bank(spends, moves) + c * (rate || 0) - cut, known = id => tr.members.some(m => m.id === id);
  // 명단에 없는 사람이 낸 돈이 있으면 합이 맞지 않는다(off). 화면에서 알린다
  const off = moves.some(m => (m.kind === 'fee' || m.kind === 'pay' || (m.kind === 'ex' && m.who)) && !known(m.who)) || (tr.way !== 'home' && spends.some(s => !s.gift && s.payer !== 'pub' && s.payer !== 'bank' && !known(s.payer)));
  const rows = tr.members.map(m => { const f = fee[m.id] || 0, p = paid[m.id] || 0, h = share[m.id] || 0, b = back[m.id] || 0, on = put.includes(m.id), c = on ? inc : 0, k = on ? cut / put.length : 0; return { id: m.id, fee: f, paid: p, share: h, inc: c, back: b, cut: k, get: f + p + c - h - b - k }; });
  // 1원 단위로 맞추고, 반올림 차이는 끝자리가 큰 사람부터
  const goal = Math.round(sum(rows, r => r.get)), fl = rows.map(r => Math.floor(r.get)); let d = goal - sum(fl, x => x);
  rows.map((r, i) => [r.get - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { rows[i].get = fl[i] + (d-- > 0 ? 1 : 0); });
  return { rate, sell: cut ? sell : null, total, gift, left, n: put.length, rows, cat, off, noRate: !rate && (spends.some(s => s.cur !== 'KRW' && !s.krw)) };
}
// 모두 더하면 꼭 100이 되는 %. 모자란 것은 끝수가 큰 것부터 1씩
export function percents(a) {
  const all = sum(a, x => x); if (!(all > 0)) return a.map(() => 0);
  const p = a.map(x => x / all * 100), f = p.map(Math.floor); let d = 100 - sum(f, x => x);
  p.map((x, i) => [x - f[i], i]).sort((x, y) => y[0] - x[0]).forEach(([, i]) => { if (d-- > 0) f[i]++; }); return f;
}
export const byDate = list => { const m = new Map(); [...list].sort((a, b) => a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.time || '') !== (b.time || '') ? ((a.time || '') < (b.time || '') ? 1 : -1) : a.id < b.id ? 1 : -1).forEach(s => m.has(s.date) ? m.get(s.date).push(s) : m.set(s.date, [s])); return [...m]; };
// AI가 준 합계 줄 자리 [위, 왼쪽, 아래, 오른쪽] 0~1000 → 넉넉히 넓힌 자를 자리(0~1). 이상하면 null = 사진 전체를 보여 준다
export function cropBox(b) {
  if (!Array.isArray(b) || b.length !== 4 || !b.every(n => Number.isFinite(n) && n >= 0 && n <= 1000)) return null;
  const [t, l, d, r] = b, h = d - t, w = r - l; if (h < 5 || w < 30 || h > 350) return null;
  const py = Math.max(h * .6, 14), px = 25, y = Math.max(0, t - py), x = Math.max(0, l - px);
  return { x: x / 1000, y: y / 1000, w: (Math.min(1000, r + px) - x) / 1000, h: (Math.min(1000, d + py) - y) / 1000 };
}
