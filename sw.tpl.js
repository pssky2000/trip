/* 새 여행 앱: 화면 파일을 버전마다 통째로 담아 두고 거기서 연다(인터넷이 느리거나 없어도 열림).
 * 같은 github.io 아래의 골프여행 앱이 저장본을 지울 수 있어, 없으면 인터넷에서 받아 다시 채운다. 기록과 서버 요청은 건드리지 않는다 */
const V = 'trip-__VER__', LIB = 'trip-lib', FILES = __FILES__;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trip-') && k !== V && k !== LIB).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
const from = async (name, req, opt) => { const c = await caches.open(name), hit = await c.match(req, opt); if (hit) return hit; const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {}); return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.origin === location.origin) { if (u.href.startsWith(self.registration.scope)) e.respondWith(from(V, q.mode === 'navigate' ? new Request('./') : q, { ignoreSearch: true, ignoreVary: true })); }
  else if (u.hostname === 'cdn.jsdelivr.net') e.respondWith(from(LIB, q, { ignoreVary: true })); // 주소에 판 번호가 있어 바뀌지 않는 글씨체와 PDF 도구
});
