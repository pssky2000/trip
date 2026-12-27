// 장소 사진: 어느 것을 보여 줄지 고르는 셈(화면 없음)
import { mins } from './time.js';
// 그 장소에 있던 시간에 찍은 내 사진. 차를 타거나 다음 곳으로 가면 끝난다(길어도 5시간). 스코어카드와 체험판 그림은 뺀다
const from = x => mins(x.time) + (x.type === 'golf' ? -30 : 5); // 골프는 티오프 전에 와 있고, 다른 곳은 시작하고 5분까지 아직 앞 장소에 있는 때가 많다
function stay(x, items) {
  const a = mins(x.time), day = items.filter(y => y.date === x.date && y !== x && mins(y.time) !== null), same = day.some(y => y.place === x.place && mins(y.time) <= a && y.type !== 'move');
  const next = day.filter(y => mins(y.time) > a && (y.type === 'move' || y.place !== x.place)).map(y => (y.type === 'move' ? mins(y.time) : from(y))), end = mins(x.end);
  return [same ? a : from(x), Math.min(a + 300, ...next, ...(end > a ? [end] : []))];
}
export function mine(i, items, pics) {
  if (!i.place || i.type === 'move') return []; const on = items.filter(x => x.place === i.place && x.type !== 'move' && mins(x.time) !== null).map(x => [x.date, ...stay(x, items)]);
  return pics.filter(p => { const t = mins(p.time); return !p.card && p.fake === undefined && t !== null && on.some(([d, a, b]) => d === p.date && t >= a && t < b); }).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)).slice(0, 8);
}
// 구글에 물어볼 만한 곳인지. 이동과 예시 장소, 자리를 모르는 곳은 묻지 않는다
export const askable = i => !!(i.place && i.type !== 'move' && !/예시/.test(i.place) && (i.gid || (typeof i.lat === 'number' && typeof i.lng === 'number')));
export const keyOf = i => i.gid || `${i.place}|${(+i.lat).toFixed(3)}|${(+i.lng).toFixed(3)}`;
