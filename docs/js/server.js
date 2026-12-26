// 서버 주소. 주소만으로는 아무것도 볼 수 없다(폰마다 받은 열쇠가 있어야 한다). 이 컴퓨터에서 시험할 때만 ?srv=로 바꿀 수 있다
const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname), t = LOCAL && new URLSearchParams(location.search).get('srv');
export const URL_ = t && /^http:\/\/127\.0\.0\.1:\d+$/.test(t) ? t : 'https://script.google.com/macros/s/AKfycbzMJhqrh0dldC6i1XZCRmAQ-MpnLrDhoVn3kCNUrKspGxlXrM3DqimNUvIc_5i8Bndsdg/exec';
export async function call(q, ms = 60000) {
  const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(q), signal: AbortSignal.timeout(ms), credentials: 'omit' });
  if (!r.ok) throw new Error('http ' + r.status); const o = await r.json(); if (o.err) throw Object.assign(new Error('서버: ' + o.err), { code: o.err, why: o.why }); return o;
}
