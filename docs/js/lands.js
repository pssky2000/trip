// 나라마다 다른 것: 시간대, 돈, 긴급 번호. 목록에 없는 나라는 [그 밖의 나라]로 직접 적는다
const h = (amb, pol) => amb === pol ? [['긴급 전화', amb, '구급차와 경찰']] : [['구급차', amb, ''], ['경찰', pol, '']];
export const LANDS = {
  태국: ['Asia/Bangkok', 'THB', h('1669', '191')], 일본: ['Asia/Tokyo', 'JPY', h('119', '110')], 베트남: ['Asia/Ho_Chi_Minh', 'VND', h('115', '113')],
  필리핀: ['Asia/Manila', 'PHP', h('911', '911')], 대만: ['Asia/Taipei', 'TWD', h('119', '110')], 중국: ['Asia/Shanghai', 'CNY', h('120', '110')],
  말레이시아: ['Asia/Kuala_Lumpur', 'MYR', h('999', '999')], 싱가포르: ['Asia/Singapore', 'SGD', h('995', '999')], 괌: ['Pacific/Guam', 'USD', h('911', '911')], 한국: ['Asia/Seoul', 'KRW', h('119', '112')]
};
export const OTHER = '그 밖의 나라';
export const helpOf = land => [...(LANDS[land]?.[2] || []).map((x, n) => ({ id: 'h' + n, role: 'help', name: x[0], phone: x[1], note: x[2] })),
  ...(land === '한국' ? [] : [{ id: 'h9', role: 'embassy', name: '영사콜센터', phone: '+82-2-3210-0404', note: '24시간, 한국어' }])];
// 한국과의 시차(시간) ↔ 시간대 이름
export const DIFF = Array.from({ length: 23 }, (_, i) => 3 - i);
export const diffTz = d => { const u = 9 + d; return u === 0 ? 'Etc/GMT' : `Etc/GMT${u > 0 ? '-' : '+'}${Math.abs(u)}`; };
export const diffTxt = d => d === 0 ? '한국과 같음' : `한국보다 ${Math.abs(d)}시간 ${d < 0 ? '늦음' : '빠름'}`;
