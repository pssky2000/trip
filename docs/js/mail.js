// 예약 메일 가져오기. 지금은 가짜 메일. 서버를 연결하면 fetchMails 가운데만 바꾼다.
// 진짜로 이을 때: 총무 구글 계정 안에서만 도는 따로 된 프로그램이 예약 메일만 골라 총무 앱에 넘긴다. 회원이 들어오는 앱에는 메일을 읽는 힘을 주지 않는다.
import { addDay } from './time.js';
const en = d => new Date(d + 'T00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }), ko = d => `${d.slice(0, 4)}년 ${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
export async function fetchMails(tr, t) {
  await new Promise(r => setTimeout(r, 1200)); const D = n => addDay(tr.from, n), H = n => t - n * 36e5, end = n => addDay(tr.to, -n);
  const ad = { id: 'x1', from: '여행사 (예시)', subject: '(광고) 겨울 골프 특가, 지금 예약하세요', at: H(3), text: `${ko(D(1))}까지 할인`, files: [] };
  if (tr.id === 't1') return [ad,
    { id: 'a1', from: '보험사 (예시)', subject: '여행자 보험 가입 확인', at: H(5), text: `여행자 보험 가입이 끝났습니다.\n상품: 해외여행자 보험 (예시)\n증권번호: SAMPLE-7788\n보험 기간: ${ko(tr.from)} ~ ${ko(tr.to)}\n총 결제금액 48,000원`, files: [{ id: 'fa1', name: '보험증권.pdf' }] },
    { id: 'a2', from: '공연 예매처 (예시)', subject: '공연 예매 확정 안내', at: H(20), text: `예매해 주셔서 감사합니다.\n상품: 파타야 저녁 공연 (예시)\n예약번호: SHOW-20931\n관람일: ${ko(D(3))}\n시작 20:30\n결제금액 160,000원\n취소는 ${ko(D(2))}까지`, files: [] },
    { id: 'a3', from: '골프 예약처 (예시)', subject: '예약 시간이 바뀌었습니다', at: H(9), text: `예약번호: 예시 G04\n골프장: 방파콩 리버사이드\n이용일 ${ko(D(4))}\n티오프 12:16\n골프 예약 확인서를 다시 보내 드립니다.`, files: [{ id: 'fa3', name: '바뀐 확인서.pdf' }] },
    { id: 'a4', from: '숙소 예약처 (예시)', subject: 'Booking confirmation', at: H(900), text: `Booking ID: 예시 H01\nHotel: Pattaya Pool Villa (sample)\nCheck-in: ${en(tr.from)}\nCheck-out: ${en(D(4))}\n4 nights`, files: [] }];
  if (tr.id === 't2') return [ad, { id: 'b1', from: 'Sample Booking', subject: 'Your booking is confirmed', at: H(30), text: `Booking ID: 5512340987\nSample Hakata Hotel\nCheck-in: ${en(tr.from)} from 15:00\nCheck-out: ${en(tr.to)}\n1 room, 3 nights\nTotal KRW 540,000\nFree cancellation before ${en(addDay(tr.from, -4))}`, files: [] }, { id: 'b2', from: '항공사 (예시)', subject: '항공권 발권 안내 e-ticket', at: H(50), text: `항공권 발권이 끝났습니다.\n예약번호: QWERTY\nKE 787 인천 - 후쿠오카\n출발 ${ko(tr.from)} 08:05`, files: [{ id: 'fb2', name: 'e-ticket.pdf' }] }];
  return [ad];
}
