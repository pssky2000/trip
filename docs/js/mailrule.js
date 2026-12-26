// 예약 메일 고르기 규칙(화면과 떨어진 순수 계산). 메일 = {id, from, subject, at, text, files:[{id,name}]}
import { readDoc, linked, span } from './voucher.js';
import { addDay } from './time.js';
const flat = s => String(s || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''), BOOK = /예약|예매|확정|확인서|가입|결제\s?완료|발권|e-?ticket|itinerary|booking|reservation|confirm/i, AD = /\(광고\)|\[광고\]|수신\s?거부.*(특가|할인)|특가|쿠폰|이벤트|unsubscribe.*(sale|deal)/i, OFF = /취소\s?(?:되었|완료|확인|처리|안내)|cancell?ed|cancellation confirm/i;
// 이 여행의 예약인지 보고, 무엇인지 붙인다. st: new 새 예약 | same 이미 있음 | diff 날짜나 시각이 다름 | off 취소됨. 아니면 null
export function judge(m, tr, vouchers, items) {
  const all = `${m.subject}\n${m.text}`, r = readDoc(all, tr); if (!BOOK.test(all) || !r.kind || (AD.test(m.subject) && !r.no)) return null;
  const has = vouchers.find(v => { const n = flat(v.no); return n.length >= 5 && flat(all).includes(n); }), inTrip = r.from && r.from >= addDay(tr.from, -1) && r.from <= tr.to; if (!has && !inTrip) return null;
  if (OFF.test(m.subject)) return has ? { st: 'off', r, v: has.id } : null;
  if (!has) return { st: 'new', r };
  const s = span(has, items), one = ['flight', 'golf'].includes(has.kind), t = linked(has, items)[0]?.time || has.time;
  return { st: s && r.from && (r.from !== s[0] || (one && r.time && t && r.time !== t)) ? 'diff' : 'same', r, v: has.id };
}
// 새로 찾은 메일을 전에 찾은 것과 합친다. 넣었거나 [안 넣기]를 누른 것은 다시 묻지 않는다
export function merge(old, found, tr, vouchers, items) {
  const by = new Map(old.map(m => [m.id, m]));
  found.forEach(m => { const o = by.get(m.id), j = judge(m, tr, vouchers, items); if (j && !o) by.set(m.id, { ...m, done: '' }); });
  return [...by.values()].sort((a, b) => b.at - a.at);
}
export const groups = (mails, tr, vouchers, items) => { const g = { new: [], off: [], diff: [], same: [], no: [] }; mails.forEach(m => { if (m.done === 'no') return g.no.push({ m }); if (m.done) return; const j = judge(m, tr, vouchers, items); if (j) g[j.st].push({ m, ...j }); }); return g; };
