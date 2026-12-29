// 일정 규칙(화면과 떨어진 순수 계산)
import { sortMin, epoch, hhmm, mins } from './time.js';
import { askText } from './where.js';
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
// 국내는 네이버지도(안드로이드는 앱의 길찾기, 앱이 없거나 다른 기기면 장소 검색), 외국은 구글 지도. 대마도와 규슈는 뺀다
export const inKorea = (i, trip) => i.lat ? i.lat > 33 && i.lat < 38.65 && i.lng > 124.5 && i.lng < 131 && !(i.lng > 129 && i.lat < 35) : (i.home ? trip?.homeTz : trip?.tz) === 'Asia/Seoul';
const NS = 'https://map.naver.com/p/search/', nv = s => NS + q(String(s || '').trim()), droid = () => /Android/i.test(globalThis.navigator?.userAgent || '') && !['localhost', '127.0.0.1'].includes(globalThis.location?.hostname); // 컴퓨터 옆 창은 안드로이드인 척해도 앱을 못 연다
const nmap = (p, web) => `intent://route/car?${Object.entries(p).map(([k, v]) => `${k}=${q(v)}`).join('&')}&appname=pssky2000.github.io#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url=${q(web)};end`;
const np = (k, i) => ({ [k + 'lat']: i.lat, [k + 'lng']: i.lng, [k + 'name']: i.place || i.name || '도착지' });
export const mapName = kr => kr ? '네이버지도' : '구글 지도';
// 여러 곳을 잇는 길은 안드로이드의 네이버지도 앱에서만(중간에 들르는 곳 다섯까지). 다른 기기면 빈 글자
export function naverRoute(st, and = droid()) {
  if (st.length < 2) return st.length ? nv(st[0].name) : ''; if (!and) return '';
  const d = st.at(-1); return nmap(Object.assign(np('s', st[0]), np('d', d), ...st.slice(1, -1).slice(0, 5).map((x, n) => np('v' + (n + 1), x))), nv(d.name));
}
export const dirUrl = (i, trip, and = droid()) => inKorea(i, trip) ? (i.lat && and ? nmap(np('d', i), nv(i.place)) : /naver\.(com|me)/.test(i.url || '') ? i.url : nv(i.place)) : i.gid ? `https://www.google.com/maps/dir/?api=1&destination=${q(i.place)}&destination_place_id=${q(i.gid)}` : i.url || `https://www.google.com/maps/dir/?api=1&destination=${q(pt(i))}`;
export const nearUrl = (what, i, city = '', kr = false) => kr ? nv(city + ' ' + what) : i && i.lat ? `https://www.google.com/maps/search/${q(what)}/@${i.lat},${i.lng},15z` : `https://www.google.com/maps/search/?api=1&query=${q((city + ' ' + what).trim())}`;
// 구글 지도 앱에서 하루 길 보기. 구글 장소 번호를 알면 이름으로, 모르면 엉뚱한 곳이 나오지 않게 좌표로 연다
const GURL = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|www\.google\.[a-z.]+\/maps)\//;
export function routeUrl(list, gidOf = i => i.gid || '') {
  const all = list.filter(i => i.place), away = all.filter(i => !i.home), p = (away.length ? away : all).map(i => { const g = gidOf(i); return { g, t: g ? i.place : pt(i), c: pt(i), u: i.url || '' }; }).filter((x, i, a) => !i || (x.c !== a[i - 1].c && !(x.g && x.g === a[i - 1].g)));
  if (!p.length) return '';
  const a = p[0], z = p.at(-1), id = (k, x) => x.g ? `&${k}=${q(x.g)}` : '';
  if (p.length < 2) return !a.g && GURL.test(a.u) ? a.u : `https://www.google.com/maps/search/?api=1&query=${q(a.t)}${id('query_place_id', a)}`;
  const w = p.slice(1, -1).slice(0, 9), ok = w.every(x => x.g); // 들르는 곳의 번호는 모두 알 때만 붙일 수 있다(순서가 같아야 함)
  return `https://www.google.com/maps/dir/?api=1&origin=${q(a.t)}${id('origin_place_id', a)}&destination=${q(z.t)}${id('destination_place_id', z)}` + (w.length ? `&waypoints=${q(w.map(x => ok ? x.t.replace(/\|/g, ' ') : x.c).join('|'))}${ok ? `&waypoint_place_ids=${q(w.map(x => x.g).join('|'))}` : ''}` : '');
}
// 그 장소만 지도에서 보기. 이름만 아는 곳은 도시를 붙여 찾고, 이름이 없으면 보낸 링크로 연다
export function placeUrl(i, trip, gidOf) {
  const t = askText(i, trip || {});
  if (inKorea(i, trip)) return /naver\.(com|me)/.test(i.url || '') ? i.url : t ? nv(i.place) : i.url || nv(pt(i));
  if (!i.lat && !t && i.url) return i.url;
  return routeUrl([i.lat || gidOf?.(i) ? i : { ...i, place: t || i.place }], gidOf);
}
// 앱 안에 넣는 구글 지도(키 없이, 한글). 지금 태국 앱에서 쓰던 주소 방식을 옮김. 좌표로 넣어서 지도에는 구글이 아는 가까운 가게 이름이 나올 수 있다
export function stops(list) {
  const o = [], all = list.filter(i => i.lat), away = all.filter(i => !i.home); // 우리나라 공항은 그곳만 있는 날에만
  (away.length ? away : all).forEach(i => { const p = o.at(-1); if (p && Math.abs(p.lat - i.lat) < 1e-4 && Math.abs(p.lng - i.lng) < 1e-4) p.ids.push(i.id); else o.push({ lat: i.lat, lng: i.lng, name: i.place, time: i.time, ids: [i.id], gid: i.gid || '' }); });
  return o.slice(0, 10);
}
// 구글 장소 번호(ChIJ…)에서 지도 주소에 쓰는 번호를 꺼낸다. 이것이 있으면 지도에 우리가 적은 이름이 나온다
export function ftid(gid) {
  try { const b = Uint8Array.from(atob(gid.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (b.length !== 20 || b[0] !== 10 || b[1] !== 18 || b[2] !== 9 || b[11] !== 17) return '';
    const h = n => '0x' + BigInt('0x' + [...b.slice(n, n + 8)].reverse().map(x => x.toString(16).padStart(2, '0')).join('')).toString(16); return h(3) + ':' + h(12); } catch { return ''; }
}
// 위성사진(!5e1) 위에 길과 이름
export function embedUrl(st) {
  const e = 'https://www.google.com/maps/embed?origin=mfe&pb=', ko = '!3m1!1sko!5m1!1sko';
  if (!st.length) return '';
  if (st.length === 1) return `${e}!1m4!2m1!1s${st[0].lat},${st[0].lng}!6i15!5e1${ko}`;
  const w = st.map(p => { const f = ftid(p.gid || ''); return f ? `!4m5!1s${f}!2s${q(p.name.replace(/!/g, ' '))}!3m2!1d${p.lat}!2d${p.lng}` : `!4m3!3m2!1d${p.lat}!2d${p.lng}`; }), n = w.join('').split('!').length - 1;
  return `${e}!1m${n + 2}!4m${n}${w.join('')}!5e1${ko}`;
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
