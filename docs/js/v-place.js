// 자세히 창 맨 위의 장소 사진. 내 사진이 있으면 그것만, 없으면 구글 지도 사진을 창을 열 때 한 장, 넘길 때 한 장씩 부른다
import { S, photo } from './store.js';
import { api, connected } from './sync.js';
import { mine, askable, keyOf } from './place.js';
import { isMember } from './me.js';
import { I, esc, $, out } from './ui.js';
const got = new Map(); let stop = false; // 이번에 앱을 켠 동안만 기억한다(구글 사진은 저장하지 않는다)
const ids = () => { try { return JSON.parse(localStorage.gids || '{}'); } catch { return {}; } };
// 사진을 찾을 때 알아 둔 구글 장소 번호
export const gidOf = i => { if (i.gid) return i.gid; const v = askable(i) && ids()[keyOf(i)]; return typeof v === 'string' ? v : ''; };
const keep = (k, v) => { try { const o = ids(); o[k] = v; localStorage.gids = JSON.stringify(o); } catch { /* 자리가 없으면 다음에 다시 찾는다 */ } };
const DAY = 864e5, noPic = k => { const v = ids()[k]; return typeof v === 'number' && Date.now() - v < 30 * DAY; };

export function hero(i) {
  const m = mine(i, S.items, S.pics), g = !m.length && !stop && !isMember() && connected() && navigator.onLine && askable(i) && !noPic(keyOf(i)), n = m.length || (g ? got.get(keyOf(i))?.total || 1 : 0);
  return n ? `<div class="hero" data-id="${i.id}"><div class="hs">${slides(n)}</div>${bits(n)}</div>` : '';
}
const slides = n => Array.from({ length: n }, () => '<figure><span class="hw">사진을 부르는 중</span></figure>').join('');
const bits = n => n > 1 ? `<button class="ha l" data-a="hgo" data-n="-1" aria-label="앞 사진" hidden>${I('l')}</button><button class="ha" data-a="hgo" data-n="1" aria-label="다음 사진">${I('r')}</button><span class="hn num">1/${n}</span>` : '';
const at = h => { const s = $('.hs', h); return Math.round(s.scrollLeft / s.clientWidth) || 0; };

export function fillHero() {
  const h = $('#sheet .hero'), i = h && S.items.find(x => x.id === h.dataset.id); if (!i) return;
  const m = mine(i, S.items, S.pics), load = n => (m.length ? own(h, m, n) : goog(h, i, n)); h.load = load; load(0); watch(h);
}
function watch(h) {
  const s = $('.hs', h); let t; s.onscroll = () => { const n = at(h), c = $('.hn', h); if (c) { c.textContent = `${n + 1}/${s.children.length}`; $('.ha.l', h).hidden = !n; $('.ha:not(.l)', h).hidden = n === s.children.length - 1; } clearTimeout(t); t = setTimeout(() => h.load(at(h)), 120); };
}
export const hgo = b => { const s = $('.hs', b.closest('.hero')); s.scrollBy({ left: +b.dataset.n * s.clientWidth, behavior: 'smooth' }); };
const show = (h, n, u, cap, bad) => { const f = $('.hs', h).children[n]; if (!f || f.dataset.ok) return; const im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.onload = () => { f.dataset.ok = 1; f.innerHTML = ''; f.append(im); if (cap) f.insertAdjacentHTML('beforeend', cap); }; im.onerror = bad; im.src = u; };
const lose = (h, n) => { if (!n) return h.remove(); const w = $('.hw', $('.hs', h).children[n]); if (w) w.textContent = '사진을 부르지 못했습니다'; };
async function own(h, m, n) {
  const f = $('.hs', h).children[n]; if (!f || f.dataset.on) return; f.dataset.on = 1;
  try { const b = await photo(m[n].id); if (!b) return lose(h, n); show(h, n, URL.createObjectURL(b), '', () => lose(h, n)); } catch (e) { console.error(e); lose(h, n); }
}
async function goog(h, i, n) {
  const f = $('.hs', h).children[n], k = keyOf(i); if (!f || f.dataset.on) return; f.dataset.on = 1;
  const c = got.get(k) || { pics: [] };
  try {
    let p = c.pics[n]; if (!p) { const id = i.gid || ids()[k]; p = await api({ a: 'pic', gid: typeof id === 'string' ? id : '', name: i.place, lat: i.lat, lng: i.lng, type: i.type, n }, 20000); c.pics[n] = p; c.total = p.total; got.set(k, c); if (!i.gid) keep(k, p.gid); }
    if (!h.isConnected) return; const s = $('.hs', h);
    if (s.children.length < p.total) { s.insertAdjacentHTML('beforeend', slides(p.total - s.children.length)); h.insertAdjacentHTML('beforeend', bits(p.total)); }
    show(h, n, p.img, `<a ${out(p.url)}>구글 지도${p.by ? `, 사진 ${esc(p.by)}` : ''}</a>`, () => { got.delete(k); lose(h, n); });
  } catch (e) {
    if (e.code === 'none' && !n) keep(k, i.gid || typeof ids()[k] !== 'string' ? Date.now() : ''); else if (['limit', 'limitm', 'nokey', 'badkey', 'what'].includes(e.code)) stop = true; else console.warn('장소 사진', e.code || e.message);
    if (h.isConnected) lose(h, n);
  }
}
