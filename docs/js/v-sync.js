// [폰·컴퓨터 함께 쓰기]: 연결 번호 넣기, 지금 맞추기, 다른 폰 연결, 끊기
import * as Y from './sync.js';
import { G, S, openTrip } from './store.js';
import { pickTrip } from './data.js';
import * as T from './time.js';
import { $, esc, sheet, closeSheet, sheetOpen, toast, go } from './ui.js';
const pick = (phone, pc) => Y.mine() === '컴퓨터' ? pc : phone;
export const line = () => { const i = Y.info, n = i.left; return { off: pick('이 폰에만 저장 중', '이 컴퓨터에만 저장 중'), ok: i.big ? `너무 긴 기록 ${i.big}개는 올리지 못함` : '모두 저장됨', busy: n ? `올리는 중, ${n}개 남음` : '맞추는 중', offline: pick('인터넷이 없어 폰에만 저장됨', '인터넷이 없어 컴퓨터에만 저장됨'), busyserver: '서버가 바빠 잠시 뒤 다시 올림', cut: '연결이 끊김. 다시 연결해 주세요' }[i.state]; };
// 저절로 맞추므로 평소에는 단추를 두지 않고, 못 올린 때에만 [다시 올리기]를 보인다
const stuck = () => ['offline', 'busyserver'].includes(Y.info.state);
const on = () => `<h3>폰·컴퓨터 함께 쓰기</h3><p id="syl"><b>${line()}</b></p><p class="sub">${Y.info.at ? `마지막으로 맞춘 때 ${T.mnum(T.dayOf(Y.info.at, 'Asia/Seoul'))}월 ${T.dnum(T.dayOf(Y.info.at, 'Asia/Seoul'))}일 ${T.clockOf(Y.info.at, 'Asia/Seoul')}` : ''}</p><div class="stack"><button class="btn" id="syre" data-a="synow"${stuck() ? '' : ' hidden'}>다시 올리기</button><button class="btn p" data-a="syadd">다른 폰·컴퓨터 연결하기</button></div><p class="syo">${pick('이 폰을', '이 컴퓨터를')} 이제 안 쓰시나요? <button class="ed" data-a="syout">연결 끊기</button></p>`;
const off = () => `<h3>폰·컴퓨터 함께 쓰기</h3><p>연결하면 폰과 컴퓨터가 같은 내용을 봅니다. 폰을 잃어버려도 기록이 남습니다.</p><form data-f="syjoin"><label class="f">연결 번호 8자리<input name="c" class="bign" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="10" required placeholder="ABCD EFGH"></label><p class="tip">컴퓨터에서 '새 여행 앱 (기록)' 시트를 열고 위쪽 메뉴 [여행 앱] › [연결 번호 보기]를 누르면 나옵니다. 이미 연결된 폰이나 컴퓨터가 있으면 그쪽의 [다른 폰·컴퓨터 연결하기]에서도 볼 수 있습니다.</p><button class="btn p" style="margin-top:14px">연결하기</button></form>`;
const why = e => e.code === 'code' ? '번호가 맞지 않거나 10분이 지났습니다. 새 번호를 받아 주세요.' : e.code ? '서버가 바쁩니다. 잠시 뒤 다시 눌러 주세요.' : '연결하지 못했습니다. 인터넷을 확인해 주세요.';
export const acts = {
  sync: () => sheet(Y.connected() ? on() : off()), synow: async () => { await Y.now(); if (sheetOpen() && $('#syl')) sheet(on()); },
  syadd: async b => { b.disabled = true; try { const c = await Y.code(); sheet(`<h3>다른 폰·컴퓨터 연결하기</h3><p>연결할 폰이나 컴퓨터에서 이 앱을 열고 [전체] › [폰·컴퓨터 함께 쓰기]에 적어 주세요.</p><p class="fxn num" style="letter-spacing:.08em">${esc(c.slice(0, 4))} ${esc(c.slice(4))}</p><p class="warn">이 번호를 넣은 곳에서는 경비까지 모두 보고 고칩니다. 총무님의 폰과 컴퓨터에만 쓰세요. 10분 동안 한 번만 쓸 수 있습니다.</p>`); } catch (e) { b.disabled = false; toast(why(e)); } },
  syout: () => sheet(`<h3>이 ${pick('폰', '컴퓨터')}의 연결을 끊을까요?</h3><p>지금 있는 기록은 ${pick('폰과', '컴퓨터와')} 서버에 그대로 남습니다. 끊은 뒤에 적는 것은 이 ${pick('폰', '컴퓨터')}에만 저장됩니다.</p><p class="warn">나중에 다시 연결하면 서버의 기록으로 바뀌어, 끊은 동안 적은 것은 지워집니다.</p><button class="btn r" style="margin-top:14px" data-a="syoutok">연결 끊기</button>`),
  syoutok: async (b, r) => { b.disabled = true; await Y.leave(); closeSheet(); r(1); toast('연결을 끊었습니다'); },
  sytake: async (b, r) => { b.disabled = true; b.textContent = '받는 중입니다'; try { await Y.take(); await openTrip(pickTrip(G.trips, '', T.now()).id); go('#plan'); r(); Y.soon(0); toast('기록을 받았습니다'); } catch (e) { console.error(e); b.disabled = false; b.textContent = '기록 받기'; toast(why(e)); } }
};
export const forms = { syjoin: async (f, r) => { const b = $('button', f); b.disabled = true; b.textContent = '연결하는 중입니다'; try { if (await Y.join(f.c.value) === 'has') return void sheet(`<h3>저장된 기록이 있습니다</h3><p>서버에 있는 기록을 이 ${pick('폰으로', '컴퓨터로')} 받습니다. <b>이 ${pick('폰', '컴퓨터')}에 있던 여행과 쓴 돈은 지워집니다.</b></p><button class="btn p" style="margin-top:14px" data-a="sytake">기록 받기</button><p class="tip">받지 않으려면 창을 닫으세요. 아무것도 바뀌지 않습니다.</p>`); closeSheet(); r(1); toast('연결했습니다. 기록을 올립니다.'); } catch (e) { console.warn(e.message); b.disabled = false; b.textContent = '연결하기'; toast(why(e)); } } };
// 서버에서 바뀐 것이 오면 화면을 새로 그린다. 창이 열려 있거나 적는 중이면 끝날 때까지 기다린다
let stale = false;
export function begin(route, draw) {
  const try_ = async () => { if (!stale || sheetOpen() || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || ['trip', 'cam'].includes(route())) return; stale = false; if (!G.trips.length) S.trip = null; else if (!G.trips.some(t => t.id === S.trip?.id)) { const had = S.trip; await openTrip(pickTrip(G.trips, '', T.now()).id); if (had) toast('볼 수 없게 된 여행이라 다른 여행을 엽니다'); } draw(true); };
  Y.start(changed => { if (changed) { stale = true; try_(); } const a = $('#syn'), b = $('#syl b'), c = $('#syre'); if (a) a.textContent = line(); if (b) b.textContent = line(); if (c && Y.info.state !== 'busy') c.hidden = !stuck(); }); setInterval(try_, 1500);
}
