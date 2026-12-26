// 바우처 규칙(화면과 떨어진 순수 계산)
// {id, kind:'flight|hotel|golf|car|safe|etc', title, no, from, to, time, phone, paid, onsite, cancel:'날짜', memo, files:[{id,name,pages,who}], airline, boughtFrom, rows:[[이름,내용]]}
import { sortMin, addDay } from './time.js';
import { at, tzOf } from './plan.js';
export const KINDS = [['flight', '항공권'], ['hotel', '숙소'], ['golf', '골프'], ['car', '차량'], ['safe', '보험'], ['etc', '표·투어']];
export const kindName = k => (KINDS.find(x => x[0] === k) || [, '그 밖'])[1];
const ord = (a, b) => a.date !== b.date ? (a.date < b.date ? -1 : 1) : sortMin(a.time) - sortMin(b.time);
export const linked = (v, items) => items.filter(i => i.v === v.id).sort(ord);
// 언제부터 언제까지 쓰나. 일정에 이어져 있으면 일정이 먼저
export function span(v, items) {
  const l = linked(v, items); if (v.kind === 'flight' && l.length) return [l[0].date, l[0].date];
  if (v.kind === 'hotel' && v.from && v.to) return [v.from, v.to];
  return l.length ? [l[0].date, l.at(-1).date] : v.from ? [v.from, v.to || v.from] : null;
}
const nights = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
// 그날 어떻게 쓰는지. 안 쓰는 날이면 null
export function useOn(v, items, d) {
  if (v.kind === 'safe') return null;
  const l = linked(v, items), s = span(v, items); if (!s) return null;
  const it = v.kind === 'flight' ? (l[0]?.date === d ? l[0] : null) : l.find(i => i.date === d);
  if (it) return { v, item: it, time: it.time, what: it.title };
  if (v.kind === 'hotel') return d >= s[0] && d < s[1] ? { v, time: d === s[0] ? v.time || '' : '', what: d === s[0] ? '체크인' : `${nights(s[0], d) + 1}일째 묵기`, night: d !== s[0] } : d === s[1] && s[0] !== s[1] ? { v, time: '', what: '체크아웃' } : null;
  if (l.length) return null;
  const one = v.kind === 'flight' || v.kind === 'golf';
  return (one ? d === s[0] : d >= s[0] && d <= s[1]) ? { v, time: d === s[0] ? v.time || '' : '', what: { flight: '출발', golf: '티오프', car: '차량' }[v.kind] || '쓰는 날' } : null;
}
const RANK = { flight: 0, golf: 1, etc: 2, hotel: 3, car: 4 }, HOLD = 60 * 6e4;
// 그날 쓰는 것 모두. main은 크게 보여 줄 것: 아직 안 지난 것 가운데 항공권, 골프, 표, 숙소, 차량 순서
export function dayUse(vouchers, items, trip, d, t) {
  const all = vouchers.map(v => useOn(v, items, d)).filter(Boolean).map(u => {
    const when = u.time ? at(u.item || { date: d, time: u.time }, trip) : null;
    // 차량처럼 하루에 여러 번 쓰는 것은 다음에 쓸 때를 보여 준다
    const next = u.item && when + HOLD <= t ? linked(u.v, items).find(i => i.date === d && at(i, trip) + HOLD > t) : null;
    return next && u.v.kind !== 'flight' ? { ...u, item: next, time: next.time, what: next.title, past: false } : { ...u, past: when !== null && when + HOLD <= t };
  }).sort((a, b) => (a.night ? 1500 : a.time ? sortMin(a.time) : 0) - (b.night ? 1500 : b.time ? sortMin(b.time) : 0));
  // 체크인이 지났어도 그날 밤 묵는 숙소는 계속 쓰는 것이다
  all.forEach(u => { if (u.v.kind === 'hotel' && u.past && span(u.v, items)[1] > d) u.past = false; });
  const main = all.filter(u => !u.past).sort((a, b) => (RANK[a.v.kind] ?? 2) - (RANK[b.v.kind] ?? 2))[0] || null;
  return { main, rest: all.filter(u => u !== main), left: all.filter(u => !u.past).length, all };
}
// 취소 기한이 가까운 것(오늘부터 n일 안)
export const soonCancel = (vouchers, today, n = 5) => vouchers.filter(v => v.cancel && v.cancel >= today && v.cancel <= addDay(today, n)).sort((a, b) => a.cancel < b.cancel ? -1 : 1);

// ── 확인서 글에서 읽기: PDF 글자나 붙여 넣은 글. 자신 없는 것은 비워 둔다 ──
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), M3 = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const iso = (y, m, d) => { y = +y; m = +m; d = +d; if (y < 100) y += 2000; if (y > 2400) y -= 543; const x = new Date(Date.UTC(y, m - 1, d)); return y > 2000 && y < 2100 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null; };
export function dates(s, trip) {
  const o = [], put = (i, d) => { if (d) o.push({ i, d }); }, run = (re, f) => { for (const m of s.matchAll(re)) put(m.index, f(m)); };
  run(/(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})(?!\d)/g, m => iso(m[1], m[2], m[3]));
  run(new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?[\\s-]*${M3},?[\\s-]*(\\d{4}|\\d{2}(?![\\d:]))`, 'gi'), m => iso(m[3], MON.indexOf(m[2].toLowerCase()) + 1, m[1]));
  run(new RegExp(`${M3}\\s*(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, 'gi'), m => iso(m[3], MON.indexOf(m[1].toLowerCase()) + 1, m[2]));
  run(/(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4})/g, m => { const a = iso(m[3], m[2], m[1]), b = iso(m[3], m[1], m[2]), ok = x => x && trip && x >= trip.from && x <= trip.to; return ok(a) ? a : ok(b) ? b : a || b; });
  return o.sort((a, b) => a.i - b.i);
}
const AIR = { TG: '타이항공', KE: '대한항공', OZ: '아시아나항공', '7C': '제주항공', LJ: '진에어', TW: '티웨이항공', BX: '에어부산', ZE: '이스타항공', RS: '에어서울', YP: '에어프레미아', JL: '일본항공', NH: '전일본공수', VN: '베트남항공', VJ: '비엣젯항공', SQ: '싱가포르항공', CX: '캐세이퍼시픽', PR: '필리핀항공', CI: '중화항공', BR: '에바항공' };
const WORDS = { flight: /e-?ticket|항공권|항공편|탑승|itinerary|boarding|flight|출국|귀국/gi, hotel: /호텔|숙소|숙박|객실|투숙|체크\s?아웃|hotel|resort|villa|check-?out|\bnights?\b|\brooms?\b/gi, golf: /티\s?오프|티타임|골프|그린피|캐디|tee[\s-]?(?:off|time)|golf|green\s?fee|caddy/gi, car: /차량|렌터카|픽업|기사|transfer|pick-?up|driver|\bvan\b|rental/gi, safe: /보험|피보험자|insurance|policy/gi, etc: /입장권|공연|투어|관람|\btour\b|admission/gi };
export function readDoc(text, trip) {
  const s = String(text || '').normalize('NFKC').replace(/[ \t\u00a0]+/g, ' '), o = {}, lines = s.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const score = Object.entries(WORDS).map(([k, re]) => [k, (s.match(re) || []).length]).sort((a, b) => b[1] - a[1]);
  const code = Object.keys(AIR).map(c => new RegExp(`(?<![A-Z0-9])${c} ?(\\d{2,4})(?![\\d,.:-])`).exec(s)).filter(Boolean).sort((a, b) => a.index - b.index)[0], isAir = code && (s.match(WORDS.flight) || []).length > 0 && (score[0][0] === 'flight' || score[0][1] < 4);
  if (isAir) { const c = code[0].slice(0, 2); Object.assign(o, { kind: 'flight', airline: AIR[c], title: `${AIR[c]} ${c} ${code[1]}` }); } else if (score[0][1]) o.kind = score[0][0];
  const no = /(?:예약\s?(?:번호|코드)|확인\s?번호|바우처\s?번호|증권\s?번호|(?:booking|confirmation|reservation|voucher|policy)\s?(?:id|no\.?|number|ref(?:erence)?\.?|code)(?:\s?(?:no\.?|number|code))?|\bPNR)\s*(?:\([^)]*\))?\s*[:#.]?\s*([A-Za-z0-9][A-Za-z0-9-]{4,19})(?![A-Za-z0-9])/gi;
  for (const m of s.matchAll(no)) if (/\d/.test(m[1]) || /^[A-Z]{5,8}$/.test(m[1])) { o.no = m[1]; break; }
  // 취소 기한: '취소'라는 말 바로 뒤나 바로 앞에 있는 날짜
  const ds = dates(s, trip), can = /취소|cancel/gi; let cut = null;
  for (const m of s.matchAll(can)) { cut = ds.find(x => x.i > m.index && x.i - m.index < 90 && !/\n\s*\n/.test(s.slice(m.index, x.i))) || ds.find(x => m.index > x.i && m.index - x.i < 45 && !s.slice(x.i, m.index).includes('\n')); if (cut) break; }
  if (cut) o.cancel = cut.d;
  const use = ds.filter(x => x !== cut), inn = use.filter(x => !trip || (x.d >= addDay(trip.from, -1) && x.d <= addDay(trip.to, 1))), near = (re, a) => { const m = re.exec(s); return m && a.find(x => x.i > m.index && x.i - m.index < 60); };
  if (o.kind === 'hotel') { const a = near(/체크\s?인|입실|check-?in|arrival/i, inn) || inn[0], b = near(/체크\s?아웃|퇴실|check-?out|departure/i, inn) || inn.find(x => a && x.d > a.d); if (a) o.from = a.d; if (a && b && b.d > a.d) o.to = b.d; }
  else if (inn.length) { o.from = inn[0].d; const z = inn.map(x => x.d).sort().at(-1); if ((o.kind === 'car' || o.kind === 'safe') && z > o.from) o.to = z; }
  const lab = { golf: /티\s?오프|티타임|tee[\s-]?(?:off|time)/i, hotel: /체크\s?인|check-?in/i, flight: /출발|depart/i, car: /픽업|pick-?up|탑승/i, etc: /시작|입장 ?시|start/i }[o.kind], tm = x => { const m = /(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?: ?(am|pm))?/i.exec(x); if (!m) return ''; let h = +m[1]; if (m[3]) h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0); return String(h).padStart(2, '0') + ':' + m[2]; };
  const li = lab ? lab.exec(s) : null; o.time = (li && tm(s.slice(li.index, li.index + 80))) || (['flight', 'golf', 'etc'].includes(o.kind) ? tm(s) : ''); if (!o.time) delete o.time;
  const pay = /(?:총\s?(?:금액|액|결제)?|합계|결제\s?금액|total|amount|grand total)[^\d\n]{0,25}(?:(₩|KRW|원)\s*)?(\d{1,3}(?:,\d{3})+|\d{4,})\s*(원|KRW)?/gi;
  for (const m of s.matchAll(pay)) if (m[1] || m[3] || /₩|KRW/.test(m[0])) { o.paid = (+m[2].replace(/,/g, '')).toLocaleString('ko-KR') + '원'; break; }
  if (!o.title) { const re = { hotel: /호텔|리조트|빌라|펜션|hotel|resort|villa/i, golf: /골프|컨트리|golf|country club/i, etc: /공연|투어|입장|tour|show/i, safe: /보험|insurance/i }[o.kind], fit = lines.filter(x => re?.test(x) && x.length < 50 && !/\d{4}/.test(x)), l = fit.find(x => /[:：]/.test(x)) || fit.find(x => !/예약|확인|취소|바우처|booking|confirm|voucher|check/i.test(x)); if (l) o.title = l.replace(/^(?:상품|호텔|숙소|골프장|hotel|property|golf course|course)\s*(?:이름|명|name)?\s*[:：]\s*/i, '').trim(); }
  return o;
}
