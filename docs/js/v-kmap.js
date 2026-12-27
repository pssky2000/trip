// 국내 지도(카카오맵). 열쇠는 연결된 폰이 서버에서 받아 이 폰에만 둔다. 열쇠가 없거나 안 되면 네이버지도 단추가 나온다
import { api, connected } from './sync.js';
import { $ } from './ui.js';
let key = null, asked = false, dead = false, sdk = null;
const saved = () => { try { return localStorage.kmap || ''; } catch { return ''; } }, keep = k => { try { if (k) localStorage.kmap = k; else delete localStorage.kmap; } catch { /* 다음에 다시 받는다 */ } };
export const ready = () => !dead && navigator.onLine && !!(key ??= saved());
// 앱을 켤 때마다 한 번 새 열쇠가 있는지 본다. 없다가 생겼거나 바뀌었으면 다시 그린다
export async function ask(redraw) {
  if (asked || !connected() || !navigator.onLine) return; asked = true;
  try { const k = (await api({ a: 'mapkey' }, 20000)).key || ''; if (k === (key ?? saved())) return; key = k; keep(k); if (!sdk) redraw(); } catch (e) { if (e.code !== 'what') asked = false; }
}
function load() {
  return sdk ||= new Promise((ok, no) => {
    const s = document.createElement('script'), t = setTimeout(() => no(new Error('늦음')), 10000), bad = e => { clearTimeout(t); no(e); };
    s.onload = () => { try { window.kakao.maps.load(() => { clearTimeout(t); ok(window.kakao.maps); }); } catch (e) { bad(e); } }; s.onerror = () => bad(new Error('카카오맵이 열쇠를 받지 않음'));
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`; document.head.append(s);
  });
}
// st: 들르는 곳(순서대로). 누르면 그 일정의 자세히 창
export async function draw(st, redraw, spot = 0) {
  const el = $('#kmap'); if (!el) return;
  try {
    const K = await load(); if (!el.isConnected) return;
    const pts = st.map(s => new K.LatLng(s.lat, s.lng)), map = new K.Map(el, { center: pts[0], level: 4 }); map.setMapTypeId(K.MapTypeId.HYBRID); map.addControl(new K.MapTypeControl(), K.ControlPosition.TOPRIGHT); el.classList.add('on'); // 위성사진 먼저, 오른쪽 위에서 지도로 바꾼다
    if (pts.length > 1) new K.Polyline({ map, path: pts, strokeWeight: 4, strokeColor: '#ffd23f', strokeOpacity: .95, strokeStyle: 'shortdash' });
    st.forEach((s, n) => { const b = document.createElement('button'); b.className = 'kpin'; b.dataset.a = 'item'; b.dataset.id = s.ids[0]; b.innerHTML = `<i>${n + 1}</i><b></b>`; b.lastChild.textContent = s.name; new K.CustomOverlay({ map, position: pts[n], content: b, yAnchor: 1.15, clickable: true, zIndex: n + 1 === spot ? 20 : 9 - n }); });
    const fit = () => { map.relayout(); if (spot) { map.setLevel(3); map.setCenter(pts[spot - 1]); } else if (pts.length > 1) { const w = new K.LatLngBounds(); pts.forEach(p => w.extend(p)); map.setBounds(w, 70, 50, 40, 50); } else map.setCenter(pts[0]); };
    fit(); let w = el.clientWidth, h = el.clientHeight; new ResizeObserver(() => { if (el.isConnected && (el.clientWidth !== w || el.clientHeight !== h)) { w = el.clientWidth; h = el.clientHeight; fit(); } }).observe(el);
  } catch (e) { console.warn('카카오맵', e.message); dead = true; if (el.isConnected) redraw(); }
}
