// 앱을 폰에 담아 두고, 새 버전이 받아져 있으면 다음에 열 때 바꾼다(쓰는 도중에는 바꾸지 않음)
if ('serviceWorker' in navigator) {
  const s = navigator.serviceWorker, had = !!navigator.serviceWorker.controller; let done = false;
  s.addEventListener('controllerchange', () => { if (had && !done && performance.now() < 8000 && !document.querySelector('dialog[open]')) { done = true; location.reload(); } });
  s.register('sw.js', { updateViaCache: 'none' }).then(r => {
    if (r.waiting && had) r.waiting.postMessage('go');
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(e => console.warn('담아 두기', e));
}
