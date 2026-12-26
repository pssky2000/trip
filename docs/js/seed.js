// 체험판 자료. 회원 이름, 예약번호, 예약처 전화는 모두 가짜다. 날짜는 처음 연 날이 여행 3일째가 되게 맞춘다.
import { addDay, dayOf } from './time.js';
export function seedVouchers() {
  const air = { kind: 'flight', no: '예시 AIR0', airline: '타이항공', foreign: true, boughtFrom: 'airline', paid: '왕복 1인 600,000원', files: [1, 2, 3, 4].map(n => ({ id: 'fa' + n, name: `회원${n} 항공권`, who: 'm' + n, pages: 1, fake: true })) }, one = id => [{ id: 'f' + id, name: '확인서', who: '', pages: 1, fake: true }];
  return [{ id: 'v1', ...air, title: '타이항공 TG 659', rows: [['공항', '인천에서 방콕']] }, { id: 'v2', kind: 'hotel', title: '파타야 풀빌라 (예시)', no: '예시 H01', paid: '1,200,000원', files: one('v2'), rows: [] },
    { id: 'v3', kind: 'car', title: '전용 차량', no: '예시 C01', paid: '골프 요금에 들어 있음', files: one('v3'), rows: [] },
    ...[['v4', '피닉스 골드', 500], ['v5', '시암 플랜테이션', 500], ['v6', '람차방', 400], ['v7', '방파콩 리버사이드', 400]].map(([id, title, c], i) => ({ id, kind: 'golf', title, no: '예시 G0' + (i + 1), paid: '1인 150,000원', onsite: `캐디팁 1인 ${c}바트`, files: one(id), rows: [] })),
    { id: 'v8', ...air, title: '타이항공 TG 656', rows: [['공항', '방콕에서 인천']] }];
}
export function seed(t) {
  const d0 = addDay(dayOf(t, 'Asia/Bangkok'), -2), D = n => addDay(d0, n), items = [];
  const P = {
    icn: ['인천국제공항 제1터미널', 37.4492, 126.4508], bkk: ['수완나품 국제공항', 13.69, 100.7501],
    villa: ['파타야 풀빌라 (예시)', 12.9372, 100.8945], ph: ['피닉스 골드 골프', 12.8263, 100.9549], si: ['시암 컨트리 클럽 플랜테이션', 12.9093, 101.0086],
    lc: ['람차방 인터내셔널', 13.0287, 101.0399], bp: ['방파콩 리버사이드', 13.5679, 101.0308], ms: ['마사지 가게 (예시)', 12.9384, 100.894],
    kr: ['한식당 (예시)', 12.9377, 100.8945], sea: ['해산물 식당 (예시)', 12.8614, 100.8955], mk: ['Runway Market', 12.9424, 100.888], bc: ['빅C 엑스트라', 12.9347, 100.8944] };
  const add = (n, time, type, title, p, o = {}) => items.push({ id: 'i' + String(items.length + 1).padStart(3, '0'), date: D(n), time, end: '', type, title, place: p ? P[p][0] : '', lat: p ? P[p][1] : null, lng: p ? P[p][2] : null, memo: '', ...o });
  const tee = (n, time, p, v, m) => add(n, time, 'golf', '티오프', p, { fixed: true, v, phone: '예시', memo: m });
  add(0, '09:35', 'flight', '인천 출발', 'icn', { home: true, fixed: true, v: 'v1', memo: 'TG 659' });
  add(0, '13:30', 'flight', '방콕 도착', 'bkk', { fixed: true, v: 'v1' });
  add(0, '14:30', 'move', '차량 타기', 'bkk', { v: 'v3', phone: '예시' });
  add(0, '16:40', 'hotel', '숙소 체크인', 'villa', { v: 'v2', phone: '예시' });
  add(0, '18:00', 'meal', '저녁', 'kr');
  [[1, '08:00', 'ph', 'v4', '캐디팁 1인 500바트'], [2, '08:04', 'si', 'v5', '정시 도착 필수. 캐디팁 1인 500바트'], [3, '07:58', 'lc', 'v6', '캐디팁 1인 400바트']].forEach(a => {
    add(a[0], '07:00', 'move', '차량 타기', 'villa', { v: 'v3', phone: '예시' }); tee(...a);
  });
  add(1, '13:30', 'meal', '점심', 'sea'); add(1, '16:30', 'massage', '마사지', 'ms'); add(1, '18:30', 'meal', '저녁', 'kr'); add(1, '20:00', 'shop', '밤거리 구경', 'mk');
  add(2, '14:00', 'rest', '숙소에서 쉬기', 'villa'); add(2, '14:30', 'massage', '마사지', 'ms'); add(2, '16:30', 'meal', '저녁', 'kr'); add(2, '19:00', 'shop', '야시장', 'mk'); add(2, '22:00', 'rest', '숙소에서 쉬기', 'villa');
  add(3, '14:00', 'rest', '숙소에서 쉬기', 'villa'); add(3, '15:00', 'massage', '마사지', 'ms'); add(3, '17:00', 'shop', '장보기', 'bc'); add(3, '19:00', 'meal', '저녁', 'kr');
  add(4, '09:30', 'hotel', '체크아웃', 'villa', { v: 'v2', phone: '예시' }); add(4, '09:50', 'move', '차량 타기', 'villa', { v: 'v3', phone: '예시', memo: '골프장까지 70분' });
  tee(4, '11:52', 'bp', 'v7', '캐디팁 1인 400바트'); add(4, '18:00', 'meal', '저녁', 'bkk', { place: '공항 근처 식당 (예시)' });
  add(4, '21:00', 'move', '공항 도착', 'bkk'); add(4, '23:45', 'flight', '방콕 출발', 'bkk', { fixed: true, v: 'v8', memo: 'TG 656' });
  add(5, '06:55', 'flight', '인천 도착', 'icn', { home: true, fixed: true, v: 'v8' });
  return {
    people: [1, 2, 3, 4].map(n => ({ id: 'm' + n, name: '회원' + n, en: 'MEMBER ' + 'ONE TWO THREE FOUR'.split(' ')[n - 1], phone: '예시' })),
    trip: { id: 't1', name: '태국 골프여행', from: D(0), to: D(5), tz: 'Asia/Bangkok', homeTz: 'Asia/Seoul', country: '태국', city: '파타야', cur: 'THB', airport: 'BKK', homeAirport: 'ICN', airportName: '방콕', homeName: '인천', back: 'v8',
      members: [1, 2, 3, 4].map(n => ({ id: 'm' + n, ticket: '예시 AIR' + n })), left: {} },
    items,
    vouchers: seedVouchers(),
    // 공공·항공사 번호만 실제(지금 앱의 연락처에서 옮김). 예약처는 예시
    contacts: [
      { id: 'c1', role: 'airline', airline: '타이항공', branch: true, name: '타이항공 한국지사', phone: '+82-2-3707-0011', note: '한국 직원이 받습니다', hours: { days: [1, 2, 3, 4, 5], from: '09:00', to: '17:00', tz: 'Asia/Seoul' } },
      { id: 'c2', role: 'airline', airline: '타이항공', name: '타이항공 콜센터', phone: '070-4591-8375', note: '24시간, 밤에는 영어' },
      { id: 'c3', role: 'airline', airline: '대한항공', name: '대한항공', phone: '+82-2-2656-2001', note: '같은 노선을 다닙니다' },
      { id: 'c4', role: 'car', name: '차량 회사', phone: '예시' }, { id: 'c5', role: 'agency', name: '골프 예약처', phone: '예시' }, { id: 'c6', role: 'hotel', name: '숙소', phone: '예시' }, { id: 'c7', role: 'insurance', name: '여행자 보험사', phone: '예시' },
      { id: 'c8', role: 'help', name: '구급차', phone: '1669' }, { id: 'c9', role: 'help', name: '관광경찰', phone: '1155', note: '도난, 사고, 다툼' }, { id: 'c10', role: 'help', name: '경찰', phone: '191' },
      { id: 'c11', role: 'embassy', name: '한국 대사관', phone: '+66-2-481-6000', note: '평일 낮, 영사과' }, { id: 'c12', role: 'embassy', name: '대사관 긴급 전화', phone: '+66-81-914-5803', note: '밤과 휴일' }, { id: 'c13', role: 'embassy', name: '영사콜센터', phone: '+82-2-3210-0404', note: '24시간, 한국어' }],
    sos: {}
  };
}
// 지난 여행 보기를 써 보기 위한 가짜 여행
export function pastSeed(t) {
  const d0 = addDay(dayOf(t, 'Asia/Seoul'), -200), D = n => addDay(d0, n), items = [];
  const P = { kix: ['간사이 국제공항', 34.432, 135.2304], ht: ['오사카 호텔 (예시)', 34.6687, 135.5013], cs: ['오사카성', 34.6873, 135.5259], db: ['도톤보리', 34.6687, 135.5013], gc: ['골프장 (예시)', 34.83, 135.43] };
  const add = (n, time, type, title, p, o = {}) => items.push({ id: 'p' + String(items.length + 1).padStart(3, '0'), date: D(n), time, end: '', type, title, place: P[p][0], lat: P[p][1], lng: P[p][2], memo: '', ...o });
  add(0, '11:00', 'flight', '오사카 도착', 'kix', { fixed: true }); add(0, '14:00', 'hotel', '숙소 체크인', 'ht'); add(0, '18:00', 'meal', '저녁', 'db');
  add(1, '07:00', 'move', '차량 타기', 'ht'); add(1, '08:30', 'golf', '티오프', 'gc', { fixed: true }); add(1, '18:30', 'meal', '저녁', 'db', { memo: '줄이 길어서 40분 기다림' });
  add(2, '10:00', 'shop', '성 구경', 'cs'); add(2, '16:00', 'flight', '오사카 출발', 'kix', { fixed: true });
  return { trip: { id: 't0', name: '일본 골프여행 (예시)', from: D(0), to: D(2), tz: 'Asia/Tokyo', homeTz: 'Asia/Seoul', country: '일본', city: '오사카', cur: 'JPY', airport: 'KIX', homeAirport: 'ICN', airportName: '오사카', homeName: '인천', back: '', members: ['m1', 'm2', 'm3'].map(id => ({ id, ticket: '' })), left: {} }, items, vouchers: [], contacts: [], sos: {} };
}
// 가짜 경비
export function moneySeed(tr) {
  const D = n => addDay(tr.from, n), spends = [], add = (n, time, title, place, cat, amt, o = {}) => spends.push({ id: 'e' + String(spends.length + 1).padStart(3, '0'), date: D(n), time, title, place, cat, amt, cur: 'THB', payer: 'pub', parts: [], ...o });
  add(-30, '', '숙소 예약', '파타야 풀빌라 (예시)', '숙소·항공', 1200000, { cur: 'KRW', payer: 'bank' });
  add(0, '14:40', '기사님 팁', '', '팁', 200); add(0, '18:50', '저녁', '한식당 (예시)', '식사', 2300); add(0, '20:10', '용돈', '', '용돈', 8000);
  add(1, '10:20', '음료', '골프장 그늘집 (예시)', '술·음료', 260); add(1, '12:40', '캐디팁', '', '팁', 2000); add(1, '14:20', '점심', '해산물 식당 (예시)', '식사', 2100, { payer: 'm2' }); add(1, '18:00', '마사지', '마사지 가게 (예시)', '마사지', 2100);
  add(2, '10:30', '음료', '골프장 그늘집 (예시)', '술·음료', 410); add(2, '12:50', '캐디팁', '', '팁', 2000); add(2, '16:00', '마사지', '마사지 가게 (예시)', '마사지', 2100);
  const moves = tr.members.map((m, i) => ({ id: 'f' + (i + 1), date: D(-40), kind: 'fee', who: m.id, krw: 1000000 })); moves.push({ id: 'x1', date: D(-1), kind: 'ex', krw: 2056000, amt: 50000 });
  return { spends, moves, rcps: [] };
}
// 가짜 점수와 사진
export function moreSeed(tr) {
  const D = n => addDay(tr.from, n), jp = tr.id === 't0', R = jp ? [['p005', D(1), '골프장 (예시)', [[47, 46], [44, 45], [51, 49]]]] : [['i007', D(1), '피닉스 골드 골프', [[46, 44], [43, 45], [50, 48], [48, 47]]]];
  return { scores: R.flatMap(([item, date, place, a]) => a.map(([out, inn], i) => ({ id: `s${item}${i}`, item, date, place, who: 'm' + (i + 1), out, inn, total: out + inn }))), pics: [[0, '18:20', 'm1'], [1, '08:10', 'm2'], [1, '13:40', 'm1'], [1, '18:40', 'm3']].map(([d, time, by], i) => ({ id: 'ph' + i, date: D(d), time, by, fake: i })) };
}
const pack = ({ trip, people, ...d }) => ({ trip, d });
export const withPast = (b, t) => { const p = pack(pastSeed(t)); return { ...b, trips: [...b.trips, p.trip], data: { ...b.data, [p.trip.id]: { ...p.d, ...moreSeed(p.trip) } } }; };
// 가족여행 두 가지(가짜): 우리 집 돈으로, 여러 집이 나눠 내기
export function famSeed(t) {
  const now = dayOf(t, 'Asia/Seoul'), D = n => addDay(now, n), P = (id, name) => ({ id, name, en: '', phone: '예시' });
  const people = [P('k1', '가족1'), P('k2', '가족2'), P('k3', '아이1'), P('k4', '형님'), P('k5', '형수'), P('k6', '조카'), P('k7', '동생')];
  const base = { homeTz: 'Asia/Seoul', homeAirport: 'ICN', homeName: '인천', airport: '', airportName: '', back: '', left: {} }, sp = (id, d, time, title, cat, amt, payer, o = {}) => ({ id, date: D(d), time, title, place: '', cat, amt, cur: 'KRW', payer, parts: [], ...o });
  const none = { items: [], vouchers: [], contacts: [], sos: {}, moves: [], rcps: [] }, m = (id, home, w = 1) => ({ id, ticket: '', home, w });
  return { people, list: [
    { trip: { ...base, id: 't2', name: '우리 가족여행 (예시)', from: D(20), to: D(23), tz: 'Asia/Tokyo', country: '일본', city: '후쿠오카', cur: 'JPY', way: 'home', members: ['k1', 'k2', 'k3'].map(id => ({ id, ticket: '' })) },
      d: { ...none, spends: [sp('e1', -5, '', '항공권', '숙소·항공', 840000, 'card'), sp('e2', -3, '', '호텔 예약', '숙소·항공', 52000, 'card', { cur: 'JPY', krw: 489000 }), sp('e3', -1, '', '기차표', '교통', 9000, 'pub', { cur: 'JPY' })], moves: [{ id: 'x1', date: D(-2), kind: 'ex', krw: 470000, amt: 50000 }] } },
    { trip: { ...base, id: 't3', name: '형제 가족여행 (예시)', from: D(40), to: D(43), tz: 'Asia/Ho_Chi_Minh', country: '베트남', city: '다낭', cur: 'VND', way: 'homes', rate: 0.055, members: [m('k1', 1), m('k2', 1), m('k3', 1, .5), m('k4', 2), m('k5', 2), m('k6', 2, 0), m('k7', 3)] },
      d: { ...none, spends: [sp('e1', -4, '', '숙소 예약', '숙소·항공', 1100000, 'k1'), sp('e2', -2, '', '차량 예약', '교통', 330000, 'k4'), sp('e3', -1, '', '공연 표', '그 밖', 2000000, 'k7', { cur: 'VND' })] } }] };
}
export const withFam = (b, t) => { const f = famSeed(t), a = f.list.filter(x => !b.trips.some(y => y.id === x.trip.id)); return { ...b, trips: [...b.trips, ...a.map(x => x.trip)], people: [...b.people, ...f.people.filter(p => !b.people.some(q => q.id === p.id))], data: { ...b.data, ...Object.fromEntries(a.map(x => [x.trip.id, x.d])) } }; };
export function demo(t) { const s = seed(t), { trip, d } = pack(s); return withFam(withPast({ trips: [trip], people: s.people, cur: trip.id, data: { [trip.id]: { ...d, ...moneySeed(trip), ...moreSeed(trip) } } }, t), t); }
