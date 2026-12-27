// 메모 보여 주기: 적은 줄은 그대로 두고, 인터넷 주소는 누르면 열리는 글로 바꾼다. 화면을 쓰지 않는 순수 계산
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const XY = '@(-?\\d{1,3}\\.\\d{3,}),(-?\\d{1,3}\\.\\d{3,})', URLS = 'https?://[^\\s<>"\']*[^\\s<>"\'.,)]', RE = () => new RegExp(`${XY}(\\s+(?=https?://))?|${URLS}`, 'g');
const a = (u, t) => `<a class="lk" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
// 바로 뒤에 주소가 있는 좌표는 같은 곳이라 뺀다. 좌표만 있으면 구글 지도로 잇는다
export function memoHtml(t) {
  const s = String(t ?? ''); let h = '', at = 0;
  for (const m of s.matchAll(RE())) { h += esc(s.slice(at, m.index)); at = m.index + m[0].length; h += m[1] ? (m[3] ? '' : a(`https://www.google.com/maps/search/?api=1&query=${m[1]},${m[2]}`, '지도 보기')) : a(m[0], /map/i.test(m[0]) ? '지도 보기' : '링크 열기'); }
  return h + esc(s.slice(at));
}
export const memoText = t => String(t ?? '').replace(RE(), '').replace(/[ \t]+$/gm, '').trim(); // 카드처럼 누를 수 없는 자리
