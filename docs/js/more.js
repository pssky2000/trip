// 찾기, 스코어, 준비물, 개인정보 지우기 규칙(화면과 떨어진 순수 계산)
import { sortMin } from './time.js';
const flat = s => String(s ?? '').toLowerCase().normalize('NFC').replace(/[\s,·.()\-]/g, '');
// 띄어 쓴 낱말이 모두 들어 있는 것만. 금액은 쉼표가 있어도 없어도 찾는다
export function find(q, d, { money = true } = {}) {
  const w = String(q || '').trim().split(/\s+/).map(flat).filter(Boolean); if (!w.length) return null;
  const hit = (...a) => { const t = a.map(flat).join('|'); return w.every(x => t.includes(x)); }, late = (a, b) => (a.date || '') < (b.date || '') ? 1 : (a.date || '') > (b.date || '') ? -1 : 0, NAME = { meal: '식사 식당 맛집', golf: '골프', massage: '마사지', shop: '쇼핑', flight: '비행기 항공', hotel: '숙소 호텔', move: '이동 차량' };
  return { items: d.items.filter(i => hit(i.title, i.place, i.memo, NAME[i.type])).sort((a, b) => a.date === b.date ? sortMin(a.time) - sortMin(b.time) : a.date < b.date ? -1 : 1),
    vouchers: d.vouchers.filter(v => hit(v.title, v.no, v.memo, v.airline, NAME[v.kind], v.kind === 'safe' ? '보험' : '')),
    spends: money ? d.spends.filter(s => hit(s.title, s.place, s.cat, s.amt, s.memo)).sort(late) : [], contacts: d.contacts.filter(c => hit(c.name, c.phone, c.note)) };
}
export const count = r => r ? r.items.length + r.vouchers.length + r.spends.length + r.contacts.length : 0;
// 라운드: 일정의 골프. 일정이 지워졌어도 적은 점수는 남는다
export function rounds(items, scores) {
  const a = items.filter(i => i.type === 'golf').map(i => ({ id: i.id, date: i.date, time: i.time, place: i.place || i.title }));
  scores.forEach(s => { if (!a.some(r => r.id === s.item)) a.push({ id: s.item, date: s.date, time: '', place: s.place }); });
  return a.sort((x, y) => x.date === y.date ? sortMin(x.time) - sortMin(y.time) : x.date < y.date ? -1 : 1);
}
export const totalOf = s => !s ? null : s.out && s.inn ? s.out + s.inn : s.total || null;
// 적은 점수가 말이 되는지. 비우면 지우는 것
export function readScore(out, inn, total) {
  const n = x => x === '' || x == null ? null : /^\d{2,3}$/.test(String(x).trim()) ? +x : NaN, o = n(out), i = n(inn), t = n(total);
  if ([o, i, t].some(Number.isNaN)) return { err: '숫자만 적어 주세요' };
  if ([o, i].some(x => x !== null && (x < 25 || x > 99))) return { err: '9홀 점수를 다시 봐 주세요' };
  if (o && i) return { out: o, inn: i, total: o + i };
  if (t !== null && (t < 55 || t > 198)) return { err: '합계를 다시 봐 주세요' };
  return o || i || t ? { out: o, inn: i, total: t } : { empty: true };
}
export function averages(members, rs, scores) {
  return members.map(m => { const a = rs.map(r => totalOf(scores.find(s => s.item === r.id && s.who === m.id))).filter(Boolean); return { id: m.id, n: a.length, avg: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null }; });
}
export function packList({ golf, abroad, unit }) {
  const o = [], add = (cat, a) => a.forEach(t => o.push({ id: `${cat}|${t}`, cat, t }));
  add('꼭 챙길 것', [...(abroad ? ['여권 (유효기간 6개월 이상)', `${unit} 현금, 해외에서 되는 카드`, '해외 데이터 (유심, 로밍)', '여행자 보험'] : ['신분증']), '휴대폰, 충전기', '보조배터리 (비행기에 들고 타기)', '먹는 약, 소화제, 밴드']);
  if (golf) add('골프', ['골프백, 항공 커버', '골프화', '장갑 여러 장', '공, 티, 볼마커', '모자, 선글라스', '팔토시', '선크림', '골프 옷']);
  add('옷과 생활', ['갈아입을 옷', '수영복', '슬리퍼', '얇은 겉옷', '세면도구, 면도기', '우산']); return o;
}
export const isGolf = (tr, items, scores = []) => items.some(i => i.type === 'golf') || scores.length > 0 || ((tr.way || 'club') === 'club' && !items.length); // 모임 여행은 일정을 넣기 전까지만 골프로 본다
// 끝난 여행에서 지우는 것: 예약번호와 확인서 파일. 일정·사진·점수·쓴 돈은 남긴다
export const scrub = (tr, vouchers) => ({ mails: [], trip: { ...tr, priv: 'gone', members: tr.members.map(m => ({ ...m, ticket: '' })) }, vouchers: vouchers.map(v => ({ ...v, no: '', phone: '', memo: '', files: [], rows: [] })) });
