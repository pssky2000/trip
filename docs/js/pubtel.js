// 새 여행에 넣을 공용 번호와, 지난 여행에서 딸려 온 연락처 가려내기(화면 없음)
import { helpOf } from './lands.js';
// 일본의 우리 공관과 맡은 곳. 주일본대사관 누리집의 공관 목록(2026-12-29 확인). 밤·휴일 번호는 공식 자료끼리 달라 넣지 않고 영사콜센터를 쓴다
const JP = [
  ['주일본 대사관 영사부', '+81-3-3455-2601', '도쿄 치바 지바 이바라키 사이타마 도치기 군마 나리타 하네다 닛코'],
  ['주고베 총영사관', '+81-78-221-4853', '고베 효고 히메지 돗토리 오카야마 가가와 다카마쓰 다카마츠 도쿠시마'],
  ['주나고야 총영사관', '+81-52-586-9221', '나고야 아이치 미에 후쿠이 기후'],
  ['주니가타 총영사관', '+81-25-255-5555', '니가타 나가노 도야마 이시카와 가나자와'],
  ['주삿포로 총영사관', '+81-11-218-0288', '삿포로 홋카이도 북해도 하코다테 오타루 아사히카와'],
  ['주센다이 총영사관', '+81-22-221-2751', '센다이 아오모리 아키타 이와테 야마가타 후쿠시마 미야기'],
  ['주오사카 총영사관', '+81-6-4256-2345', '오사카 교토 시가 나라 와카야마'],
  ['주요코하마 총영사관', '+81-45-621-4531', '요코하마 가나가와 시즈오카 야마나시 하코네 가마쿠라'],
  ['주히로시마 총영사관', '+81-82-505-2100', '히로시마 시마네 야마구치 에히메 마쓰야마 마츠야마 고치 미야지마', { note: '평일 08:45~17:30, 점심 12~13시', hours: { days: [1, 2, 3, 4, 5], from: '08:45', to: '17:30', tz: 'Asia/Tokyo' } }],
  ['주후쿠오카 총영사관', '+81-92-771-0461', '후쿠오카 기타큐슈 사가 나가사키 대마도 쓰시마 오이타 벳푸 유후인 구마모토 미야자키 가고시마 오키나와 나하']
].map(([name, phone, where, o], n) => ({ where: where.split(' '), c: { id: 'jp' + n, role: 'embassy', name, phone, note: '밤과 휴일에는 영사콜센터로', ...o } }));
const inTxt = s => { const w = String(s || '').split(/[^가-힣]+/).filter(Boolean); return JP.filter(x => x.where.some(k => w.some(t => t.startsWith(k)))).map(x => structuredClone(x.c)); };
// 도시에 맞는 공관. 도시를 비웠거나 모르는 곳이면 여행 이름에서 찾고, 그래도 없으면 넣지 않는다
export const officeOf = (land, city, name = '') => land !== '일본' ? [] : inTxt(city).length ? inTxt(city) : inTxt(name);
const tail = p => String(p || '').replace(/\D/g, '').slice(-8), same = (a, b) => !!tail(a.phone) && tail(a.phone) === tail(b.phone);
// 나라 어디서나 쓰는 짧은 긴급 번호(예: 관광경찰 1155)
const short = c => c.role === 'help' && /^\d{2,5}$/.test(String(c.phone || '').trim());
const add = (list, more) => { more.forEach(c => { if (!list.some(x => same(x, c))) list.push(c); }); return list; };
const base = tr => [...helpOf(tr.country), ...officeOf(tr.country, tr.city, tr.name)];
// 새 여행의 연락처: 공용 번호만. 가이드·여행사·차·보험처럼 그 여행에만 맞는 것은 지난 여행에서 가져오지 않는다
// 일본은 도시마다 맡은 공관이 달라 대사관 번호도 가져오지 않는다
export const freshTel = (tr, old = []) => add(base(tr), structuredClone(old.filter(c => short(c) || (c.role === 'embassy' && tr.country !== '일본'))));
// 이미 만든 여행에 지난 여행에서 딸려 온 것. 예전에는 번호표(id)까지 그대로 옮겨서 그것으로 알아본다
export function carried(tr, cs, olds) {
  const pub = base(tr);
  return cs.filter(c => !short(c) && !pub.some(p => same(p, c)) && !(c.role === 'embassy' && tr.country !== '일본') && olds.some(o => o.id === c.id && (o.name === c.name || same(o, c))));
}
// 고른 것을 빼고 빠진 공용 번호를 채운다
export const tidyTel = (tr, cs, out) => add(cs.filter(c => !out.includes(c.id)), base(tr));
export const missing = (tr, cs) => base(tr).filter(c => !cs.some(x => same(x, c)));
