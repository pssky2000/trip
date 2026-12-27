// 전체 일정표: 여행 모든 날을 한 장에. 가로는 날짜, 세로는 시각
import { S } from './store.js';
import * as T from './time.js';
import { dayItems } from './plan.js';
import { title, pickDay } from './v-plan.js';
import { I, $, esc, go } from './ui.js';
/** 줄(시각)과 칸(날짜)으로 나눈다. 새벽 일정은 그 전날 밤 아래로, 시각을 안 정한 것은 맨 아래로 */
export function grid(items, from, to) {
  const days = []; for (let d = from; d <= to; d = T.addDay(d, 1)) days.push(d);
  const rows = new Map(); days.forEach((d, n) => dayItems(items, d).forEach(i => { const m = T.sortMin(i.time), h = m === 9999 ? 99 : Math.floor(m / 60); if (!rows.has(h)) rows.set(h, days.map(() => [])); rows.get(h)[n].push(i); }));
  return { days, rows: [...rows].sort((a, b) => a[0] - b[0]).map(([h, cells]) => ({ h: h === 99 ? '미정' : `${h % 24}시`, cells })) };
}
export function render(v) {
  const { days, rows } = grid(S.items, S.trip.from, S.trip.to), td = T.dayOf(T.now(), S.trip.tz), on = d => d === td ? ' now' : '';
  v.innerHTML = `<a class="back" href="#plan">${I('l')}일정</a><h1>전체 일정표</h1>${rows.length ? `<div class="tt" tabindex="0" role="region" aria-label="전체 일정표"><table><thead><tr><td></td>${days.map(d => { const w = T.wday(d); return `<th scope="col" class="${w === '토' ? 'sat' : w === '일' ? 'sun' : ''}${on(d)}"><button data-a="wday" data-d="${d}" aria-label="${T.mnum(d)}월 ${T.dnum(d)}일 ${w}요일 일정 보기"><b class="num">${T.mnum(d)}/${T.dnum(d)}</b> ${w}</button></th>`; }).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row" class="num">${r.h}</th>${r.cells.map((c, n) => `<td class="${on(days[n])}">${c.map(i => `<button class="ti ${esc(i.type)}" data-a="item" data-id="${i.id}"><span class="num">${esc(i.time || '미정')}</span>${esc(title(i))}</button>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="blank">아직 일정이 없습니다.</p>'}`;
  const t = $('.tt', v), n = $('thead .now', v); if (t && n) t.scrollLeft = n.offsetLeft - 60;
}
export const acts = { wday: b => { pickDay(b.dataset.d); go('#plan'); } };
