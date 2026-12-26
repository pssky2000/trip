// 시각 계산. 일정의 시각은 그곳 시각이고, 비교는 모두 실제 순간(ms)으로 한다.
const LATE = 240; // 04:00 전은 그날 밤늦은 일정
let fake = 0;
export function setNow(ms) { fake = ms ? ms - Date.now() : 0; }
export const now = () => Date.now() + fake;

const fmts = {};
function parts(ms, tz) {
  const f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  return Object.fromEntries(f.formatToParts(ms).map(p => [p.type, p.value]));
}
export function dayOf(ms, tz) { const p = parts(ms, tz); return `${p.year}-${p.month}-${p.day}`; }
export function clockOf(ms, tz) { const p = parts(ms, tz); return `${p.hour}:${p.minute}`; }
export function addDay(d, n) { return new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10); }
export const mins = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
export const sortMin = t => { const v = mins(t); return v === null ? 9999 : v < LATE ? v + 1440 : v; };
export function hhmm(v) { v = ((v % 1440) + 1440) % 1440; return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); }
export function epoch(date, time, tz) {
  const v = mins(time); if (v === null) return null;
  const want = Date.parse((v < LATE ? addDay(date, 1) : date) + 'T00:00Z') + v * 6e4;
  let t = want;
  for (let i = 0; i < 2; i++) { const p = parts(t, tz); t += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); }
  return t;
}
const W = '일월화수목금토';
export const wday = d => W[new Date(d + 'T00:00Z').getUTCDay()];
export const dnum = d => +d.slice(8);
export const mnum = d => +d.slice(5, 7);
export function span(ms) {
  const m = Math.max(0, Math.ceil(ms / 6e4)), h = Math.floor(m / 60);
  return h ? `${h}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`;
}
