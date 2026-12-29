// 이름만 있는 장소의 위치 찾기: 무엇을 어떻게 물을지(화면 없음)
export const needSpot = i => !!(i && i.place && !i.lat && !/예시/.test(i.place));
// 같은 이름이 여러 도시에 있어 도시(없으면 나라)를 붙여 묻는다. 우리나라 공항에는 붙이지 않는다
export function askText(i, trip) {
  const p = i.place === '지도에서 고른 곳' ? '' : i.place.trim(), c = i.home ? '' : (trip.city || trip.country || '').trim();
  return !p || !c || p.includes(c) ? p : `${p} ${c}`;
}
