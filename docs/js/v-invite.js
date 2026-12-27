// 총무가 회원을 초대하고 끊는 곳
import * as Y from './sync.js';
import { S, members } from './store.js';
import * as T from './time.js';
import { $, esc, sheet, sheetOpen, closeSheet, toast } from './ui.js';
const ONE = '<p class="warn one"><b>꼭 1:1 카톡으로 보내 주세요.</b>단톡방에 올리면 다른 사람이 먼저 열 수 있습니다.</p>';
let list = {}, link = '', at = 0;
const local = ['localhost', '127.0.0.1'].includes(location.hostname), srv = new URLSearchParams(location.search).get('srv');
const BASE = local && !srv ? 'https://pssky2000.github.io/trip/' : location.origin + location.pathname + (local ? location.search : '');
const md = t => { const d = T.dayOf(t, 'Asia/Seoul'); return `${T.mnum(d)}월 ${T.dnum(d)}일`; }, who = id => members().find(m => m.id === id);
export const stateOf = id => { const x = list[id]; return !Y.connected() || !at ? '' : x?.on ? '폰 연결됨' : x?.sent ? '링크 만듦, 아직 안 엶' : '아직 초대 안 함'; };
const paint = () => document.querySelectorAll('[data-dev]').forEach(e => { const s = stateOf(e.dataset.dev); e.textContent = s && e.dataset.pre ? ', ' + s : s; });
export async function look() { if (!Y.connected()) return; try { list = (await Y.api({ a: 'devs' }, 20000)).list; at = Date.now(); paint(); } catch (e) { console.warn('연결된 폰', e.message); } }
function open(id) {
  const m = who(id), x = list[id] || {};
  if (!Y.connected()) return sheet(`<h3>${esc(m.name)} 초대</h3><p>회원마다 자기 링크를 카톡으로 보냅니다. 누르면 바로 들어오고, 처음 누른 폰에서만 열립니다.</p><p class="tip">[전체] › [폰·컴퓨터 함께 쓰기]로 먼저 연결해야 링크를 만들 수 있습니다.</p>`);
  sheet(`<h3>${esc(m.name)} 초대</h3><p>${x.on ? `<b>${md(x.on)}에 폰을 연결했습니다.</b> 폰을 바꿨으면 새 링크를 보내 주세요. 새 폰에서 열면 전에 쓰던 폰은 끊깁니다.` : x.sent ? `<b>${md(x.sent)}에 만든 링크를 아직 열지 않았습니다.</b> 새로 만들면 전에 보낸 링크는 못 씁니다.` : '이 회원만 쓰는 링크입니다. 처음 누른 폰에서만 열리고, 14일 안에 열어야 합니다.'}</p><button class="btn p" style="margin-top:16px" data-a="invmake" data-id="${id}">${x.on || x.sent ? '새 링크 만들기' : '초대 링크 만들기'}</button>${x.on || x.sent ? `<button class="btn r" data-a="kick" data-id="${id}">${x.on ? '이 회원 폰 끊기' : '보낸 링크 없애기'}</button>` : ''}`);
}
export const acts = {
  invite: async b => { const id = b.dataset.id; open(id); const t = at; await look(); if (at !== t && sheetOpen() && $(`#sheet [data-a=invmake][data-id="${id}"]`)) open(id); },
  invmake: async b => { const id = b.dataset.id; b.disabled = true; b.textContent = '만드는 중입니다'; try { link = BASE + '#in/' + (await Y.api({ a: 'invite', who: id }, 30000)).code; sheet(`<h3>링크를 만들었습니다</h3><p>${esc(who(id).name)} 님만 쓰는 링크입니다.</p>${ONE}<button class="btn p" style="margin-top:16px" data-a="invsend" data-id="${id}">카톡으로 보내기</button>`); look(); } catch (e) { console.warn(e.message); b.disabled = false; b.textContent = '초대 링크 만들기'; toast(e.code === 'none' ? '이 회원이 아직 서버에 올라가지 않았습니다. 잠시 뒤 다시 눌러 주세요.' : '만들지 못했습니다. 인터넷을 확인해 주세요.'); } },
  invsend: async b => { const text = `${S.trip.name} 앱 초대\n${who(b.dataset.id).name} 님만 쓰는 링크입니다. 처음 누른 폰에서만 열리니 다른 사람에게 보내지 마세요.\n${link}`; if (navigator.share && /Android|iPhone|iPad/.test(navigator.userAgent)) try { await navigator.share({ text }); closeSheet(); return; } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text); toast('복사했습니다. 카톡에 붙여 넣어 주세요.'); } catch { sheet(`<h3>길게 눌러 복사해 주세요</h3><textarea rows="6" readonly>${esc(text)}</textarea>`); } },
  kick: b => { const m = who(b.dataset.id), on = list[m.id]?.on; sheet(`<h3>${on ? `${esc(m.name)} 님 폰을 끊을까요?` : '보낸 링크를 없앨까요?'}</h3><p>${on ? '그 폰에서 이 앱의 여행 내용이 사라집니다. 올린 사진과 점수는 그대로 남습니다.' : '전에 보낸 링크로는 들어올 수 없게 됩니다.'} 다시 초대할 수 있습니다.</p><button class="btn r" style="margin-top:16px" data-a="kickok" data-id="${m.id}">${on ? '끊기' : '없애기'}</button>`); },
  kickok: async b => { b.disabled = true; try { list = (await Y.api({ a: 'kick', who: b.dataset.id }, 30000)).list; paint(); closeSheet(); toast('끊었습니다'); } catch (e) { console.warn(e.message); b.disabled = false; toast('끊지 못했습니다. 다시 눌러 주세요.'); } }
};
