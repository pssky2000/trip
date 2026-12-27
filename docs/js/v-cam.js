// 영수증 찍기: 누르면 바로 저장하고 뒤에서 읽는다. 이어서 찍을 수 있다
import { S, addRcp, patchRcp, pic, uid } from './store.js';
import * as T from './time.js';
import { status } from './data.js';
import { fm } from './money.js';
import { read, drawSample, SAMPLES } from './reader.js';
import { hold, soon, connected } from './sync.js';
import { I, $, esc, toast } from './ui.js';
let stream = null, ask = 0, shots = [], sample = 0, tell = () => {};
const busy = new Set(), late = new Set();
// 읽는 일은 찍은 기기만 한다. 다른 기기가 함께 읽으면 서로 덮어쓴다
const DEV = (() => { try { return localStorage.dev ||= uid(); } catch { return uid(); } })();
export const onChange = fn => { tell = fn; };
export const today = () => status(S.trip, T.now()) === 'past' ? S.trip.to : T.dayOf(T.now(), S.trip.tz);

async function work(tr, rid, blob, n, date) {
  const tid = tr.id;
  if (busy.has(rid)) return; busy.add(rid); const t0 = Date.now(), free = hold();
  let r; try { r = await read(blob, tr, date, n); } catch (e) { console.error(e); r = { fail: 'error' }; }
  free();
  // 붐비면 20초 뒤에 저절로 한 번 더 읽는다
  if (r.fail === 'busyai' && !late.has(rid)) { late.add(rid); await new Promise(o => setTimeout(o, 20000)); try { r = await read(blob, tr, date, n); } catch (e) { console.error(e); } }
  try { await patchRcp(tid, rid, { st: r.total > 0 ? 'ask' : 'bad', r, sec: Math.round((Date.now() - t0) / 100) / 10 }); } catch (e) { console.error(e); } finally { busy.delete(rid); }
  tell();
}
// 다시 읽기. 인터넷이 없어 못 읽은 것은 이어지면 저절로 다시 읽는다
export async function again(id) { const r = S.rcps.find(x => x.id === id); if (!r || r.st === 'read') return; await patchRcp(S.trip.id, id, { st: 'read', dev: DEV, at: Date.now() }); tell(); await resume(); }
addEventListener('online', async () => { if (S.trip) for (const r of S.rcps.filter(x => x.st === 'bad' && x.r?.fail === 'net')) await again(r.id); });
// 읽다가 앱을 껐던 영수증을 다시 읽는다
// 다른 기기가 찍은 것은 3분이 지나도 그대로이고 사진이 와 있을 때만 대신 읽는다
export async function resume() { const id = S.trip.id, mine = x => !x.dev || x.dev === DEV; for (const r of S.rcps.filter(x => x.st === 'read' && !busy.has(x.id) && (mine(x) || Date.now() - x.at > 180000))) { const b = await pic(r.id, id); if (b) work(S.trip, r.id, b, r.sample, r.date); else if (mine(r)) { await patchRcp(id, r.id, { st: 'bad', r: { fail: 'error' } }); tell(); } } }

async function shrink(src, w, h) {
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('사진을 만들지 못함')), 'image/jpeg', .8));
}
async function put(blob, n) {
  const rec = { id: 'r' + uid(), st: 'read', dev: DEV, at: Date.now(), date: today(), time: T.clockOf(T.now(), S.trip.tz), ...(n === undefined ? {} : { sample: n }) };
  try { await addRcp(rec, blob); } catch (e) { console.error(e); toast('사진을 저장하지 못했습니다. 폰의 저장 공간을 확인해 주세요.'); return; }
  shots.push(rec.id); work(S.trip, rec.id, blob, n, rec.date); tell();
}
export function update() {
  const el = $('#camMsg'); if (!el) return;
  const x = S.rcps.find(r => r.id === shots.at(-1));
  el.innerHTML = !x ? (stream ? '영수증이 화면에 다 들어오게 찍으세요' : '') : x.st === 'read' ? '사진을 저장했습니다.<br>읽는 동안 더 찍어도 됩니다.' : x.st === 'ask' ? `${esc(x.r.title)} ${fm(x.r.total, x.r.cur || S.trip.cur)}<br>다 읽었습니다.` : '사진을 저장했습니다.<br>금액은 경비에서 적어 주세요.';
  $('#camN').textContent = shots.length ? shots.length + '장 찍음' : ''; $('#camEnd').textContent = shots.length ? '확인하기' : '닫기';
}
export function render(v) {
  stop(); shots = []; const my = ++ask; soon(0); // 찍기 전에 서버를 미리 깨워 둔다
  v.innerHTML = `<div class="camv"><h1>영수증 찍기</h1><div class="view" id="camView"><p>카메라를 켜는 중입니다</p></div><p class="stt" id="camMsg" role="status"></p><div class="ctl"><span id="camN" class="num"></span><button class="shut" data-a="snap" aria-label="찍기" disabled></button><button class="fin" id="camEnd" data-a="camEnd">닫기</button></div><div class="ctl2"><label>${I('pic')}사진에서 고르기<input type="file" accept="image/*" multiple class="hid" data-c="rfile"></label>${connected() ? '' : `<button data-a="fakeRcp">${I('memo')}예시로 해 보기</button>`}</div></div>`;
  const no = t => { if (my === ask && $('#camView')) $('#camView').innerHTML = `<p>${t}</p>`; };
  if (!navigator.mediaDevices?.getUserMedia) return no('이 브라우저에서는 카메라를 열 수 없습니다.<br>[사진에서 고르기]를 눌러 주세요.');
  navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1920 } } }).then(async s => {
    if (my !== ask) return void s.getTracks().forEach(t => t.stop());
    stream = s; const el = document.createElement('video'); Object.assign(el, { muted: true, playsInline: true, srcObject: s }); $('#camView').replaceChildren(el); await el.play().catch(() => {}); if (my === ask && $('.shut')) { $('.shut').disabled = false; update(); }
  }).catch(e => no(e.name === 'NotAllowedError' ? '카메라가 막혀 있습니다. 주소창 옆에서 카메라를 허용하거나<br>[사진에서 고르기]를 눌러 주세요.' : '카메라를 찾지 못했습니다.<br>[사진에서 고르기]를 눌러 주세요.'));
}
export function stop() { ask++; if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
export const acts = {
  camEnd: () => location.replace('#money'),
  snap: async b => { const el = $('#camView video'); if (!el?.videoWidth || b.disabled) return; b.disabled = true; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); try { await put(await shrink(el, el.videoWidth, el.videoHeight)); } catch (e) { console.error(e); toast('찍지 못했습니다. 다시 눌러 주세요.'); } b.disabled = false; },
  fakeRcp: async b => { if (connected()) return; b.disabled = true; const n = sample++ % SAMPLES.length; try { await put(await drawSample(n), n); } finally { b.disabled = false; } }
};
export const changes = {
  rfile: async el => { const fs = [...el.files]; el.value = ''; for (const f of fs) { try { const m = await createImageBitmap(f, { imageOrientation: 'from-image' }); await put(await shrink(m, m.width, m.height)); m.close(); } catch (e) { console.error(e); toast('사진 하나를 열지 못했습니다'); } } }
};
