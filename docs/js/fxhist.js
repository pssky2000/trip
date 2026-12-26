// 환율 흐름. 우리나라 원으로 석 달치. 받은 것은 폰에 두고, 인터넷이 없으면 그것을 보여 준다. 보내는 것은 나라 돈 이름뿐
const KEY = c => 'fxh-' + c, get = async u => { const c = new AbortController(), k = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(k); } };
export async function history(cur, t) {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY(cur))); } catch {}
  if (old && t - old.at < 6 * 36e5) return old.pts;
  try {
    const a = await get(`https://api.frankfurter.dev/v2/rates?base=${cur}&quotes=KRW&from=${new Date(t - 92 * 864e5).toISOString().slice(0, 10)}`), pts = a.map(x => [x.date, +x.rate]).filter(x => x[1] > 0);
    if (pts.length < 2) throw new Error('빈 답'); try { localStorage.setItem(KEY(cur), JSON.stringify({ at: t, pts })); } catch {} return pts;
  } catch (e) { if (old) return old.pts; throw e; }
}
// 그림에 쓸 자리 계산
export function shape(pts, w, h, pad = 10) {
  const v = pts.map(p => p[1]), hi = Math.max(...v), lo = Math.min(...v), d = hi - lo || hi * .01 || 1, t0 = Date.parse(pts[0][0]), t1 = Date.parse(pts.at(-1)[0]) || t0 + 1;
  return { hi, lo, at: pts.map(p => [(Date.parse(p[0]) - t0) / (t1 - t0 || 1) * (w - 2 * pad) + pad, h - pad - (p[1] - lo) / d * (h - 2 * pad)]) };
}
