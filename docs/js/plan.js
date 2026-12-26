// 일정 규칙(화면과 떨어진 순수 계산)
import { sortMin, epoch, hhmm, mins } from './time.js';
export const dayItems = (items, d) => items.filter(i => i.date === d).sort((a, b) => sortMin(a.time) - sortMin(b.time) || (a.id < b.id ? -1 : 1));
export const tzOf = (it, trip) => it.home ? trip.homeTz : trip.tz;
export const at = (it, trip) => epoch(it.date, it.time, tzOf(it, trip));
const GRACE = 10 * 6e4; // 시작하고 10분까지는 그 일정을 크게
export function nextItem(items, trip, t) {
  return items.filter(i => i.type !== 'rest' && at(i, trip) !== null && at(i, trip) + GRACE > t)
    .sort((a, b) => at(a, trip) - at(b, trip))[0] || null;
}
// 이 일정부터 뒤를 n분 옮길 때. 티오프·비행기처럼 고정된 것을 만나면 거기서 멈추고, 그 시각에 빠듯하면 알려 준다
const TIGHT = 30;
export function shiftPlan(items, id, n) {
  const it = items.find(i => i.id === id), day = dayItems(items, it.date), move = [];
  let stop = null;
  for (const x of day.slice(day.indexOf(it))) {
    if (x.id !== id && x.fixed) { stop = x; break; }
    if (mins(x.time) === null || sortMin(x.time) + n >= 1440 + 240) continue;
    move.push({ id: x.id, title: x.title, from: x.time, to: hhmm(mins(x.time) + n), end: x.end ? hhmm(mins(x.end) + n) : '' });
  }
  const gap = stop && move.length ? sortMin(stop.time) - sortMin(move.at(-1).from) - n : null;
  return { move, stop, gap, tight: n > 0 && gap !== null && gap < TIGHT };
}
// 구글 지도에서 복사한 글에서 이름·좌표·링크 읽기
export function readPlace(text) {
  const url = (/(https?:\/\/\S+)/.exec(text) || [])[1] || '';
  const out = { name: text.replace(/https?:\/\/\S+/g, '').trim().split('\n')[0].trim(), url };
  const c = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(url) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(url);
  if (c) { out.lat = +c[1]; out.lng = +c[2]; }
  const n = /\/maps\/place\/([^/@?]+)/.exec(url);
  if (n && !out.name) { try { out.name = decodeURIComponent(n[1].replace(/\+/g, ' ')); } catch {} }
  return out;
}
const q = encodeURIComponent;
const pt = i => i.lat ? `${i.lat},${i.lng}` : i.place;
export const dirUrl = i => i.gid ? `https://www.google.com/maps/dir/?api=1&destination=${q(i.place)}&destination_place_id=${q(i.gid)}` : i.url || `https://www.google.com/maps/dir/?api=1&destination=${q(pt(i))}`;
export const nearUrl = (what, i, city = '') => i && i.lat ? `https://www.google.com/maps/search/${q(what)}/@${i.lat},${i.lng},15z` : `https://www.google.com/maps/search/?api=1&query=${q((city + ' ' + what).trim())}`;
export function routeUrl(list) {
  const p = list.filter(i => i.place).map(pt).filter((x, i, a) => x !== a[i - 1]);
  if (p.length < 2) return p.length ? `https://www.google.com/maps/search/?api=1&query=${q(p[0])}` : '';
  return `https://www.google.com/maps/dir/?api=1&origin=${q(p[0])}&destination=${q(p[p.length - 1])}` + (p.length > 2 ? `&waypoints=${q(p.slice(1, -1).slice(0, 9).join('|'))}` : '');
}
// 앱 안에 넣는 구글 지도(키 없이, 한글). 지금 태국 앱에서 쓰던 주소 방식을 옮김. 좌표로 넣어서 지도에는 구글이 아는 가까운 가게 이름이 나올 수 있다
export function stops(list) {
  const o = [];
  list.filter(i => i.lat && !i.home).forEach(i => { const p = o.at(-1); if (p && Math.abs(p.lat - i.lat) < 1e-4 && Math.abs(p.lng - i.lng) < 1e-4) p.ids.push(i.id); else o.push({ lat: i.lat, lng: i.lng, name: i.place, time: i.time, ids: [i.id] }); });
  return o.slice(0, 10);
}
export function embedUrl(st) {
  const e = 'https://www.google.com/maps/embed?origin=mfe&pb=', ko = '!3m1!1sko!5m1!1sko';
  if (!st.length) return '';
  if (st.length === 1) return `${e}!1m3!2m1!1s${st[0].lat},${st[0].lng}!6i15${ko}`;
  const n = st.length * 4;
  return `${e}!1m${n + 1}!4m${n}${st.map(p => `!4m3!3m2!1d${p.lat}!2d${p.lng}`).join('')}${ko}`;
}
export const flightUrl = (from, to, date) => 'https://www.google.com/travel/flights?hl=ko&curr=KRW&q=' + q(`One way flights from ${from} to ${to} on ${date} for 1 adult`);
// 전화 받는 시간인지. hours = {days:[1..5], from:'09:00', to:'17:00', tz}
export function isOpen(c, t, dayOf, clockOf) {
  if (!c.hours) return true;
  const h = c.hours, d = new Date(dayOf(t, h.tz) + 'T00:00Z').getUTCDay(), m = mins(clockOf(t, h.tz));
  return h.days.includes(d) && m >= mins(h.from) && m < mins(h.to);
}
// 그날 일정을 카톡으로 보낼 글
export const dayText = (name, head, list) => `[${name}] ${head}\n\n` + list.map(i => [i.time || '시각 미정', i.place && i.title && i.place !== i.title ? `${i.title} (${i.place})` : i.place || i.title].join(' ')).join('\n');
