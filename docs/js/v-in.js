// 회원이 카톡으로 받은 자기 링크를 눌렀을 때. 카톡 안에서 열리면 다음에 못 들어오므로 폰의 인터넷 앱으로 넘긴다
import * as Y from './sync.js';
import { $, esc, I } from './ui.js';
const kakao = /KAKAOTALK/i.test(navigator.userAgent), key = 'inkey';
export const code = () => /^#in\/([0-9a-f]{32})$/.exec(location.hash)?.[1] || '';
const box = (h, b) => `<div class="inp"><img src="img/m/tic.svg" alt=""><h1>${h}</h1>${b}</div>`;
export const msg = (v, h, t) => { document.body.classList.add('oncam'); v.innerHTML = box(h, `<p>${t}</p>`); };
export async function render(v) {
  document.body.classList.add('oncam');
  if (kakao) { const u = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); v.innerHTML = box('여행 앱으로 갑니다', `<p>폰의 인터넷 앱에서 열어야 다음에도 바로 들어올 수 있습니다.</p><a class="btn p" href="${esc(u)}">인터넷 앱에서 열기</a><p class="tip">열리지 않으면 카톡 화면의 점 세 개를 누르고 [다른 브라우저로 열기]를 골라 주세요.</p>`); location.href = u; return; }
  v.innerHTML = box('여는 중입니다', ''); const c = code();
  try { const p = await Y.peek(c); v.innerHTML = box(`${esc(p.name)} 님,<br>함께 가요`, `<p>일정과 바우처를 보고, 사진과 점수를 올리는 앱입니다.</p><button class="btn p" id="ingo">시작하기</button><p class="tip">지금 이 폰에서만 열리는 ${esc(p.name)} 님 전용 링크입니다. 본인이 아니면 누르지 마세요.</p>`);
    $('#ingo').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = '받는 중입니다'; try { let k = localStorage.getItem(key); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem(key, k); } await Y.accept(c, k); localStorage.removeItem(key); history.replaceState(null, '', '#plan'); location.reload(); } catch (x) { console.warn(x.message); if (x.code === 'code') return bad(v); b.disabled = false; b.textContent = '시작하기'; let w = $('.warn', v); if (!w) b.insertAdjacentHTML('afterend', '<p class="warn">연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.</p>'); } }; }
  catch (x) { if (x.code === 'code') return bad(v); v.innerHTML = box('연결하지 못했습니다', '<p>인터넷을 확인하고 다시 눌러 주세요.</p><button class="btn p" id="inre">다시 해 보기</button>'); $('#inre').onclick = () => render(v); }
}
const bad = v => msg(v, '쓸 수 없는 링크입니다', '다른 폰에서 이미 열었거나 오래된 링크입니다. 총무에게 새 링크를 보내 달라고 해 주세요.');
