// 장소 사진: 어느 것을 보여 줄지 고르는 셈(화면 없음)
import { mins } from './time.js';
// 그 장소에 있던 시간에 찍은 내 사진. 시작부터 다음 일정까지(길어도 5시간). 스코어카드와 체험판 그림은 뺀다
export function mine(i, items, pics) {
  if (!i.place) return []; const on = items.filter(x => x.place === i.place && x.type !== 'move' && mins(x.time) !== null), out = [];
  for (const p of pics) { const t = mins(p.time); if (p.card || p.fake !== undefined || t === null) continue;
    if (on.some(x => { if (x.date !== p.date) return false; const a = mins(x.time), nx = items.filter(y => y.date === x.date && y !== x && y.place !== x.place && mins(y.time) !== null && mins(y.time) > a).map(y => mins(y.time)), b = Math.min(a + 300, ...nx); return t >= a && t < b; })) out.push(p); }
  return out.sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)).slice(0, 8);
}
// 구글에 물어볼 만한 곳인지. 이동과 예시 장소, 자리를 모르는 곳은 묻지 않는다
export const askable = i => !!(i.place && i.type !== 'move' && !/예시/.test(i.place) && (i.gid || (typeof i.lat === 'number' && typeof i.lng === 'number')));
export const keyOf = i => i.gid || `${i.place}|${(+i.lat).toFixed(3)}|${(+i.lng).toFixed(3)}`;
