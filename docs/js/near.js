// 근처 찾기 규칙(화면과 떨어진 순수 계산). 영업 시간은 일주일을 분으로 센 [연 때, 닫는 때]의 묶음(일요일 0시가 0)
import { mins, hhmm, dayOf, clockOf } from './time.js';
const WEEK = 10080;
const EAT = { 태국: ['태국 음식', 'thai'], 일본: ['일본 음식', 'japanese'], 베트남: ['베트남 음식', 'vietnamese'], 중국: ['중국 음식', 'chinese'], 대만: ['중국 음식', 'chinese'] };
export const KINDS = { meal: '맛집', massage: '마사지', shop: '쇼핑할 곳', golf: '골프장', hotel: '숙소' };
export const kindOf = type => KINDS[type] ? type : 'etc';
export const nameOf = type => KINDS[type] || '가 볼 만한 곳';
export const foods = land => [['', '전체'], ['korean', '한식'], ...(EAT[land] ? [[EAT[land][1], EAT[land][0]]] : []), ['seafood', '해산물']];
export function km(a, b) {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const far = k => k < .995 ? `${Math.max(10, Math.round(k * 100) * 10)}m` : `${k < 10 ? k.toFixed(1) : Math.round(k)}km`;
export const weekMin = (t, tz) => new Date(dayOf(t, tz) + 'T00:00Z').getUTCDay() * 1440 + mins(clockOf(t, tz));
// 그 시각에 여는지. 모르면 null
export function openAt(per, m) {
  if (!per) return null;
  for (const [a, b] of per) for (const x of [m, m + WEEK]) if (x >= a && x < b) return { on: true, left: b - x, all: b - a >= WEEK - 1440, till: hhmm(b) };
  const next = per.map(([a]) => (a - m + WEEK) % WEEK).sort((x, y) => x - y)[0];
  const ago = per.map(([, b]) => (m - b + 2 * WEEK) % WEEK).sort((x, y) => x - y)[0];
  return { on: false, wait: next ?? null, from: next === undefined ? '' : hhmm(m + next), ago: ago ?? null, shut: ago === undefined ? '' : hhmm(m - ago) };
}
export function openTxt(o) {
  if (!o) return '영업 시간 모름';
  if (o.on) return o.all ? '24시간 영업' : o.left <= 60 ? `곧 닫음, ${o.till}까지` : `${o.till}까지`;
  if (o.wait !== null && o.wait < 720 && o.wait <= o.ago) return `${o.from}에 엶`;
  return o.ago !== null && o.ago < 720 ? `${o.shut}에 닫음` : o.wait !== null && o.wait < 720 ? `${o.from}에 엶` : '쉬는 날';
}
// 오늘부터 7일 안이면 명절까지 반영된 시간(now), 아니면 보통 시간(per)
export function rank(places, base, t, now, tz, type) {
  const golf = type === 'golf', inn = type === 'hotel'; // 숙소는 영업 시간을 따지지 않는다
  const m = weekMin(t, tz), days = Math.round((Date.parse(dayOf(t, tz)) - Date.parse(dayOf(now, tz))) / 864e5), soon = days >= 0 && days <= 6;
  const all = places.map(p => {
    const k = km(base, p), o = inn ? null : openAt(soon && p.now ? p.now : p.per, m), n = p.n || 0;
    return { ...p, km: k, o, pt: ((p.r || 0) * n + 200) / (n + 50) - k * (golf ? .01 : .12) - (o?.on && !o.all && o.left <= 60 ? .5 : 0) };
  }).sort((a, b) => b.pt - a.pt);
  return { open: [...all.filter(p => p.o?.on), ...all.filter(p => !p.o)], shut: all.filter(p => p.o && !p.o.on) };
}
// 어디를 기준으로 찾을지. 정한 장소가 있으면 그곳, 없거나 위치를 모르면 앞 일정(앞에 없으면 그날 다른 일정). day는 그날 일정을 시각 순서로. 단추 순서도 시간대로(앞 일정이 왼쪽)이고, 처음 고르는 것은 firstOf
export function bases(day, i, name = x => x.place) {
  const has = x => x.lat && !x.home, n = day.indexOf(i), prev = day.slice(0, n).reverse().find(has), other = prev || day.slice(n + 1).find(has), pt = (k, tag, x) => ({ k, tag, lat: x.lat, lng: x.lng, name: name(x) });
  const o = []; if (i.place && i.lat) o.push(pt('self', '이 일정', i));
  if (other && (prev || !o.length) && !(o.length && km(o[0], other) < .05)) o.unshift(pt('prev', prev ? '앞 일정' : '다른 일정', other));
  return o;
}
export const firstOf = bs => bs.find(b => b.k === 'self') || bs[0] || null;
