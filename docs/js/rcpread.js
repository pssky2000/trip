// AI가 읽은 영수증을 믿을 만한 것만 골라 앱에서 쓰는 모양으로(화면·통신과 떨어진 순수 계산)
import { CATS, num } from './money.js';
const real = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
// 태국 영수증은 불기(2569)나 두 자리(69, 26)로 적는다. AI가 69를 2069로 풀어 쓰기도 한다
export function dateOf(s) { const m = /^(\d{2,4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim()); if (!m) return ''; let y = +m[1]; if (y < 100) y += y >= 60 ? 2500 : 2000; if (y > 2400) y -= 543; else if (y >= 2060 && y < 2100) y -= 43; const d = `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; return real(d) ? d : ''; }
const txt = (s, n) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '';
// 한글 소리로 옮기다 남은 태국 글자는 뺀다
const thai = s => /[가-힣]/.test(s) ? s.replace(/[\u0e00-\u0e7f]+/g, '').replace(/\s+/g, ' ').trim() : s;
// tr 여행, date 찍은 날. 돌려주는 것: {total, cur, sure, box, title, place, cat, date, time} 또는 {fail}
export function clean(j, tr, date, sure) {
  if (!j || typeof j !== 'object') return { fail: 'error' }; if (j.receipt === false) return { fail: 'not' };
  const raw = typeof j.total === 'string' ? num(j.total) : j.total, total = Number.isFinite(raw) && raw > 0 && raw < 1e10 ? Math.round(raw * 100) / 100 : 0, cur = /^[A-Z]{3}$/.test(j.currency) ? j.currency : tr.cur, d = dateOf(j.date), tm = /^([01]?\d|2[0-3]):[0-5]\d/.exec(j.time || '');
  const o = { title: txt(j.what, 40), place: thai(txt(j.store, 60)), ...(j.pay === 'card' || j.pay === 'cash' ? { pay: j.pay } : {}), cat: CATS.includes(j.category) ? j.category : '그 밖' };
  if (d && d >= tr.from && d <= tr.to) { o.date = d; if (tm) o.time = tm[0].padStart(5, '0'); } else if (!d && tm && !date) o.time = tm[0].padStart(5, '0');
  if (d && !o.date) o.off = d; // 여행 기간 밖의 날짜: 그대로 쓰지 않고 알려만 준다
  if (!total) return { ...o, fail: 'blur' }; if (cur !== tr.cur && cur !== 'KRW') return { ...o, fail: 'cur', cur }; return { ...o, total, cur, sure: !!sure, box: Array.isArray(j.box_2d) ? j.box_2d.map(Number) : null };
}
// 답이 늦으면(5초) 다른 AI에게도 함께 물어 먼저 온 믿을 만한 답을 쓴다. ask(n)은 n번째 AI부터 묻는다
export const SLOW = 5000;
export function race(ask, slow = SLOW) {
  return new Promise((ok, no) => {
    let open = 0, soft, err, end = false; const fin = (f, v) => { if (end) return; end = true; clearTimeout(t); f(v); };
    const run = n => { open++; ask(n).then(r => { if (r.sure) fin(ok, r); else soft ||= r; }, e => { err ||= e; }).finally(() => { if (!--open) soft ? fin(ok, soft) : fin(no, err); }); };
    const t = setTimeout(() => { if (!end) run(1); }, slow); run(0);
  });
}
