// 급할 때 누구 전화를 보여 줄지(화면 없음)
const flat = s => String(s || '').replace(/\s/g, '').toLowerCase();
// 그 항공권의 항공사 연락처인지. 손으로 넣은 연락처에는 항공사 칸이 없어 이름으로 본다
export const ofAir = (c, f) => c.airline ? c.airline === f.airline : !!flat(f.airline) && flat(c.name).includes(flat(f.airline));
// 바우처에 적은 전화를 연락처처럼. 같은 번호는 한 번만
export function fromVoucher(vs) {
  const seen = new Set(), o = [];
  for (const v of vs) { const k = v.phone === '예시' ? v.id : String(v.phone || '').replace(/\D/g, ''); if (!k || seen.has(k)) continue; seen.add(k); o.push({ name: v.kind === 'flight' && v.boughtFrom !== 'agency' && v.airline || v.title, phone: v.phone, note: '바우처에 적은 번호' }); }
  return o;
}
