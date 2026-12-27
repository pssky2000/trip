// 장소 사진: 구글에 물어볼 곳 고르기(화면 없음)
// 구글에 물어볼 만한 곳인지. 이동과 예시 장소, 자리를 모르는 곳은 묻지 않는다
export const askable = i => !!(i.place && i.type !== 'move' && !/예시/.test(i.place) && (i.gid || (typeof i.lat === 'number' && typeof i.lng === 'number')));
export const keyOf = i => i.gid || `${i.place}|${(+i.lat).toFixed(3)}|${(+i.lng).toFixed(3)}`;
