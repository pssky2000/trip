// 일정마다 거기서 쓴 돈 찾기(화면과 떨어진 순수 계산). 쓴 돈 하나는 일정 하나에만 붙이고, 확실하지 않으면 붙이지 않는다
import { mins } from './time.js';
const flat = s => String(s || '').toLowerCase().replace(/[\s.,·()\-_/]/g, ''), CAT = { 식사: 'meal', '술·음료': 'meal', 마사지: 'massage', 쇼핑: 'shop', 골프: 'golf' };
const has = (a, b) => a.length > 2 && b.length > 2 && (a.includes(b) || b.includes(a)), at = t => t ? mins(t) : null;
function pick(l, s) { // 같은 곳이 하루에 여러 번이면: 적은 시각에 가장 가까운 것, 시각이 없으면 종류가 맞는 것, 그다음 처음 것
  if (l.length < 2) return l[0]; const t = at(s.time), k = l.filter(i => i.type === CAT[s.cat]), a = k.length ? k : l; if (t === null) return a[0];
  return [...a].sort((x, y) => Math.abs((at(x.time) ?? 9999) - t) - Math.abs((at(y.time) ?? 9999) - t))[0];
}
// s.item: 직접 고른 일정의 번호, 'none'이면 일정 없음, 비어 있으면(또는 그 일정이 지워졌으면) 저절로 찾는다
export function itemOf(s, items) {
  if (s.item === 'none') return null; const own = s.item && items.find(i => i.id === s.item); if (own) return own;
  const day = items.filter(i => i.date === s.date && i.type !== 'flight'), nm = flat(s.title), pl = flat(s.place), one = l => l.length === 1 ? l[0] : null; if (!day.length) return null;
  // 가게나 이름이 일정의 장소와 같다
  const here = day.filter(i => { const p = flat(i.place); return p && (pl ? has(p, pl) : p.length > 2 && nm.includes(p)); }); if (here.length) return pick(here, s);
  const same = day.filter(i => nm.length > 2 && flat(i.title) === nm); if (same.length) return pick(same, s);
  if (s.cat === '용돈') return one(day.filter(i => i.type === 'golf')); // 용돈은 그날 골프에(사용자 결정)
  if (s.cat === '교통') return null; const t = at(s.time);
  // 이름은 달라도 그 종류의 일정이 있는 시간에 냈다(영수증에는 가게 이름이 영어로 찍히곤 한다)
  if (t !== null) { const l = day.filter(i => i.type === CAT[s.cat] && at(i.time) !== null && t >= at(i.time) - 10 && t <= Math.max(at(i.end) ?? 0, at(i.time) + (i.type === 'golf' ? 330 : 120)) + 20); return one(l); }
  if (pl) return null; // 다른 가게라고 적혀 있다
  const w = /^(아침|점심|저녁)/.exec(nm)?.[1]; if (w) return /용$/.test(nm) ? null : one(day.filter(i => i.type === 'meal' && i.title.includes(w)));
  if (/^마사지/.test(nm)) return one(day.filter(i => i.type === 'massage')); if (/캐디|그늘집|그린피|카트/.test(nm)) return one(day.filter(i => i.type === 'golf')); return null;
}
export const spentOn = (item, items, spends) => spends.filter(s => (s.item || s.date === item.date) && itemOf(s, items)?.id === item.id);
