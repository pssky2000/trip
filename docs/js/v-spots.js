// 위스키 가게: 지역을 고르면 번호 지도와 목록. 가게를 누르면 그 가게 지도로 바뀐다. 총무와 부관리자만 본다
import { S } from './store.js';
import * as Q from './spots.js';
import { top } from './v-more.js';
import { I, $, esc, out } from './ui.js';
let area = '', pick = 0; const mq = matchMedia('(min-width:640px)');
export function render(v) {
  const all = Q.spotsOf(S.trip), as = Q.areasOf(all); if (!all.length) return void location.replace('#all'); if (!as.includes(area)) { area = as[0]; pick = 0; }
  const ps = all.filter(p => p.area === area), wide = mq.matches; // 펼친 화면은 일정처럼 왼쪽이 지도, 오른쪽(오른손)이 목록
  v.innerHTML = `<div class="wide"><div class="c1${wide ? ' mapc' : ''}">${top('위스키')}<div class="chips four">${as.map(a => `<button data-a="sarea" data-v="${esc(a)}" aria-pressed="${a === area}">${esc(a)}</button>`).join('')}</div><div id="spm"></div></div><div class="c2">${wide ? `<div class="lvl" aria-hidden="true">${top('위스키')}</div><h2 class="sec">${esc(area)} 가게 ${ps.length}곳</h2>` : ''}<div class="spls">${ps.map(p => `<div class="ln ct spl" data-no="${p.no}"><button class="sp" data-a="spick" data-n="${p.no}"><span class="mk">${p.no}</span><span class="sp"><b>${esc(p.name)}</b><small>${esc(p.memo)}${p.star ? `${p.memo ? ', ' : ''}별점 ${p.star}` : ''}</small></span></button><a class="mini" ${out(Q.walkUrl(p))}>${I('way')}길찾기</a></div>`).join('')}<p class="tip">별점은 2026년 11월에 본 것입니다. 가기 전에 [가게 정보]에서 여는 시간을 확인하세요.</p></div></div></div>`;
  paint();
}
function paint() {
  const el = $('#spm'); if (!el) return; const all = Q.spotsOf(S.trip), p = all.find(x => x.no === pick), ps = all.filter(x => x.area === area);
  document.querySelectorAll('.spl').forEach(e => e.classList.toggle('on', +e.dataset.no === pick));
  if (!navigator.onLine) { el.innerHTML = '<div class="map"><p class="sub">인터넷이 연결되지 않아 지도를 볼 수 없습니다.</p></div>'; return; }
  if (p) { el.innerHTML = `<div class="map"><iframe src="${esc(Q.oneUrl(p))}" title="${esc(p.name)} 지도" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div><div class="pill"><b>${p.no}. ${esc(p.name)}</b><button data-a="spick" data-n="0">모두 보기</button></div><a class="btn" style="margin:10px 0" ${out(Q.infoUrl(p))}>가게 정보</a>`; return; }
  el.innerHTML = '<div class="map spm"></div>'; const m = $('.spm', el), w = m.clientWidth, h = m.clientHeight, t = Q.plate(ps, w, h);
  m.innerHTML = `<iframe src="${esc(Q.plateUrl(t, w, h))}" title="${esc(area)} 위스키 가게 지도" tabindex="-1" referrerpolicy="no-referrer-when-downgrade"></iframe>${t.pins.map(x => `<button class="mk" data-a="spick" data-n="${x.no}" style="left:${x.x.toFixed(1)}px;top:${x.y.toFixed(1)}px" aria-label="${x.no}. ${esc(ps.find(q => q.no === x.no).name)}">${x.no}</button>`).join('')}`;
}
let last = innerWidth; addEventListener('resize', () => { if (innerWidth !== last) { last = innerWidth; if (!pick) paint(); } }); // 폰을 펼치면 번호 자리를 다시 잡는다
export const acts = {
  sarea: (b, r) => { area = b.dataset.v; pick = 0; r(1); },
  spick: b => { pick = +b.dataset.n; paint(); if (pick && !mq.matches) $('#spm').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
};
