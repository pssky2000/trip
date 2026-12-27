const P = {
  phone: '<rect x="3.500" y="6.500" width="9" height="14" rx="2"/><path d="M15.500 17.500h3a2 2 0 0 0 2-2v-10a2 2 0 0 0-2-2h-5a2 2 0 0 0-2 2"/><path d="M7 17.500h2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', tic: '<path d="M4 7h16v3.2a1.9 1.9 0 0 0 0 3.6V17H4v-3.2a1.9 1.9 0 0 0 0-3.6z"/><path d="M14.5 7v10" stroke-dasharray="2 2.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', won: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M15.5 14.500h2"/>', all: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.500" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.500" width="6.5" height="6.5" rx="1.6"/><rect x="13.500" y="13.500" width="6.5" height="6.5" rx="1.6"/>',
  way: '<path d="M20 4 3.500 10.800l7 2.700 2.700 7z"/>', tel: '<path d="M6 3.500h3l1.600 4.200-2 1.600a12 12 0 0 0 6.100 6.100l1.600-2 4.200 1.600v3a2 2 0 0 1-2.200 2C10.900 19.300 4.700 13.100 4 5.700a2 2 0 0 1 2-2.200z"/>', sos: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17v.1"/>',
  cam: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.400"/>', pad: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8.500 8h7M8.500 12.500h.1M12 12.500h.1M15.500 12.500h.1M8.500 16.500h.1M12 16.500h.1M15.500 16.500h.1"/>', mic: '<rect x="9" y="3.500" width="6" height="10.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  pin: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>', pic: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="m5 17 4.500-4.500 3 3 3-3L19 16"/><circle cx="9" cy="9.500" r="1.300"/>', memo: '<path d="M5 5h14v10.500h-7L8 19v-3.500H5z"/>',
  mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4.500 7.500 7.500 6 7.500-6"/>', find: '<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>', talk: '<path d="M4 5h11v8H9l-3 3v-3H4z"/><path d="M18 9h2v8h-2v3l-3-3h-4"/>', ppl: '<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M15.500 5.800a3 3 0 0 1 0 5.400M17 14c2.200.6 3.500 2.400 3.500 5"/>', car: '<path d="M4 16.500v-4l2-5.500h12l2 5.500v4zM4 12.500h16"/><path d="M6 16.500V19M18 16.500V19M7.500 14.500h.1M16.500 14.500h.1"/>', list: '<path d="m4 7 1.500 1.500L8 6M4 13l1.500 1.500L8 12M4 19l1.500 1.500L8 18M11.500 7.500H20M11.500 13.500H20M11.500 19.500H20"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', old: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', flag: '<path d="M9 19V3.500l9 4-9 4"/><path d="M5.500 18.500c1.500-1 9-1 11 0s-1 2-5.500 2-7-1-5.500-2z"/>', down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', say: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  d: '<path d="m6 10 6 6 6-6"/>', l: '<path d="m14 6-6 6 6 6"/>', r: '<path d="m10 6 6 6-6 6"/>', air: '<path d="M4 17.500h16M4.500 9.500l2 3.500 13-3.200c1-.3 1.300-1.800-.6-2l-4 .7L9 4.500l-1.800.5 3 4.600-3 .8-1.500-1.300z"/>', med: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>', pass: '<rect x="5.500" y="3.500" width="13" height="17" rx="2"/><circle cx="12" cy="10.500" r="3"/><path d="M9 17h6"/>', pen: '<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.500 19 4 20z"/><path d="M14 6.500l3.500 3.500"/>', swap: '<path d="M7 4 3.500 7.500 7 11M3.500 7.500H17M17 13l3.500 3.500L17 20M20.500 16.500H7"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>' };
export const I = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const $ = (s, r = document) => r.querySelector(s);

const dlg = $('#sheet'), box = $('#sheetIn');
// 창을 열면 방문 기록을 하나 넣어 폰의 뒤로 단추로 닫히게 한다
export function sheet(html) {
  box.innerHTML = '<i class="grip" aria-hidden="true"></i>' + html + '<button class="x" data-a="close">닫기</button>';
  if (!dlg.open) { history.pushState({ sheet: 1 }, ''); dlg.showModal(); }
  dlg.scrollTop = 0; 
  return box;
}
export function closeSheet() { if (dlg.open) { dlg.close(); if (history.state?.sheet) history.back(); } }
// 창이 열린 채 다른 화면으로: 창의 방문 기록을 그 화면으로 바꾼다(뒤로 가기와 엇갈리지 않게)
export function go(h) { if (dlg.open) dlg.close(); location.replace(h); }
export const sheetOpen = () => dlg.open;
addEventListener('popstate', () => { if (dlg.open && !history.state?.sheet) dlg.close(); });
dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });

// 끌기: 손잡이나 제목을 잡고 내리면 창이 따라 내려오고, 충분히 내리면 닫힌다
let dy = null;
box.addEventListener('pointerdown', e => { if (e.isPrimary && !matchMedia('(min-width:640px)').matches && e.target.closest('.grip,#sheetIn>h3')) { dy = e.clientY; box.setPointerCapture(e.pointerId); } });
box.addEventListener('pointermove', e => { if (dy !== null) dlg.style.transform = `translateY(${Math.max(0, e.clientY - dy)}px)`; });
const drop = e => { if (dy === null) return; const far = e.type === 'pointerup' && e.clientY - dy > 80; dy = null; dlg.style.transform = ''; if (far) closeSheet(); };
box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
// 아래 메뉴를 위로 끌면 fn. 끈 뒤에 따라오는 누름은 무시한다
export function pullUp(el, fn) {
  let y = null, x = 0, pulled = 0;
  el.addEventListener('pointerdown', e => { if (e.isPrimary) { y = e.clientY; x = e.clientX; } });
  addEventListener('pointermove', e => { if (y !== null && y - e.clientY > 28 && y - e.clientY > Math.abs(e.clientX - x)) { y = null; pulled = Date.now(); fn(); } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (y === null && pulled) pulled = Date.now(); y = null; });
  addEventListener('click', e => { if (e.isTrusted && Date.now() - pulled < 350) { e.preventDefault(); e.stopPropagation(); } pulled = 0; }, true);
  el.addEventListener('dragstart', e => e.preventDefault());
}
let tt;
export const hush = () => { clearTimeout(tt); $('#toast').innerHTML = ''; };
export function toast(msg, act) {
  const t = $('#toast'); clearTimeout(tt); document.querySelectorAll('.dt').forEach(e => e.remove());
  if (dlg.open) { const d = document.createElement('div'); d.className = 'dt'; d.setAttribute('role', 'status'); d.textContent = msg; box.append(d); tt = setTimeout(() => d.remove(), 3500); return; }
  t.innerHTML = `<div><span class="sp">${esc(msg)}</span>${act ? `<button data-a="${act[1]}">${esc(act[0])}</button>` : ''}</div>`;
  tt = setTimeout(() => { t.innerHTML = ''; }, act ? 8000 : 3500);
}
// 화면 가득 여는 창. 폰의 뒤로 단추로 이것만 닫힌다
export function full(cls, label) {
  const d = document.createElement('dialog'), pop = () => { d.close(); d.remove(); }; d.className = cls; d.setAttribute('aria-label', label); document.body.append(d); d.showModal(); history.pushState({ ...history.state, full: 1 }, '');
  addEventListener('popstate', pop, { once: true }); d.addEventListener('cancel', e => { e.preventDefault(); history.back(); }); return d;
}
// 카톡 등으로 보내기. 안 되는 브라우저면 복사
export async function send(text) { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text }); return; } await navigator.clipboard.writeText(text); toast('복사했습니다. 카톡에 붙여 넣으세요.'); } catch (e) { if (e?.name !== 'AbortError') toast('보내지 못했습니다. 다시 눌러 주세요.'); } }
// 전화: '예시' 번호는 걸지 않고 알려만 준다
export const telAttr = p => p === '예시' ? 'href="#" data-a="fakeTel"' : `href="tel:${esc(String(p).replace(/[^+\d]/g, ''))}"`;
export const mi = k => `<img class="mi" src="img/m/${k}.svg" alt="">`; // 색 있는 그림(Fluent Emoji, MIT)
export const out = u => `href="${esc(u)}"${u.startsWith('intent:') ? '' : ' target="_blank" rel="noopener"'}`;
