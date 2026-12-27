// 여행 여러 개와 사람을 다루는 규칙(화면·저장과 떨어진 순수 계산)
import { dayOf } from './time.js';
export const VER = 2;
export const PER_TRIP = ['items', 'vouchers', 'contacts', 'sos', 'spends', 'moves', 'rcps', 'scores', 'pics', 'packs', 'notes', 'mails'];
export const empty = () => ({ items: [], vouchers: [], contacts: [], sos: {}, spends: [], moves: [], rcps: [], scores: [], pics: [], packs: [], notes: [], mails: [] });

// 'past' | 'now' | 'next'
export function status(tr, t) { return dayOf(t, tr.homeTz) > tr.to ? 'past' : dayOf(t, tr.homeTz) < tr.from ? 'next' : 'now'; }
// 이름 옆에 붙이는 말: 여행 중 / 며칠 뒤 / 지난 여행
export function when(tr, t) { const k = status(tr, t), n = Math.round((Date.parse(tr.from) - Date.parse(dayOf(t, tr.homeTz))) / 864e5); return k === 'now' ? '여행 중' : k === 'past' ? '지난 여행' : n === 1 ? '내일 출발' : `${n}일 뒤`; }
// 지난 여행은 보기만. 총무가 잠금을 풀면(open) 고칠 수 있다
// 혼자 가는 여행: '우리 집 돈으로'이면서 사람이 하나
export const solo = tr => tr.way === 'home' && tr.members.length === 1;
export const locked = (tr, t) => status(tr, t) === 'past' && !tr.open;
// 앱을 열 때 보여 줄 여행: 지금 여행 → 마지막에 보던(지나지 않은) 여행 → 가장 가까운 여행 → 가장 최근 지난 여행
export function pickTrip(trips, cur, t) {
  const st = k => trips.filter(x => status(x, t) === k), c = trips.find(x => x.id === cur), now = st('now');
  if (now.length) return now.includes(c) ? c : now[0];
  if (c && status(c, t) === 'next') return c;
  return st('next').sort((a, b) => a.from < b.from ? -1 : 1)[0] || st('past').sort((a, b) => a.to > b.to ? -1 : 1)[0] || null;
}
// 사람은 여행과 따로 한 번만 적고, 여행에는 그 사람 번호(id)와 그 여행에서만 쓰는 것(예약번호)을 적는다
export const memberList = (tr, people) => tr.members.map(m => ({ name: '이름 없음', en: '', phone: '', ...people.find(p => p.id === m.id), ...m }));

// 여행이 하나뿐이던 첫 틀(판 1)을 옮긴다
export function migrate(old) {
  const id = 't1', people = old.trip.members.map(m => ({ id: m.id, name: m.name, en: m.en || '', phone: m.phone || '' }));
  const trip = { ...old.trip, id, members: old.trip.members.map(m => ({ id: m.id, ticket: m.ticket || '' })) };
  return { trips: [trip], people, cur: id, data: { [id]: Object.fromEntries(PER_TRIP.map(k => [k, old[k] ?? empty()[k]])) } };
}

// 전화번호: +82 10-… 과 010-… 을 같은 번호로 본다
export function phone(raw) {
  let s = String(raw || '').trim(); if (!s || s === '예시') return s;
  const plus = s.startsWith('+') || s.startsWith('00'); s = s.replace(/\D/g, '').replace(/^00/, '');
  if (plus && s.startsWith('82')) s = '0' + s.slice(2).replace(/^0/, ''); else if (plus) return '+' + s;
  if (/^01\d{8,9}$/.test(s)) return s.replace(/^(\d{3})(\d+)(\d{4})$/, '$1-$2-$3');
  if (/^02\d{7,8}$/.test(s)) return s.replace(/^(02)(\d+)(\d{4})$/, '$1-$2-$3');
  if (/^0\d{9,10}$/.test(s)) return s.replace(/^(\d{3})(\d+)(\d{4})$/, '$1-$2-$3');
  return s;
}
const best = tels => { const a = tels.map(phone).filter(Boolean); return a.find(x => x.startsWith('010')) || a[0] || ''; };
export const fromPicker = list => list.map(c => ({ name: (c.name?.[0] || '').trim(), phone: best(c.tel || []) })).filter(c => c.name || c.phone);

// 연락처 파일(.vcf). 옛 안드로이드가 쓰는 QUOTED-PRINTABLE 한글도 읽는다
export function fromVcf(text) {
  const qp = s => { const b = []; for (let i = 0; i < s.length; i++) { if (s[i] === '=' && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) { b.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; } else b.push(...new TextEncoder().encode(s[i])); } return new TextDecoder().decode(new Uint8Array(b)); };
  const un = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
  return text.replace(/=\r?\n/g, '').replace(/\r?\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1).map(card => {
    let fn = '', n = ''; const tel = [];
    for (const l of card.split(/\r?\n/)) {
      const c = l.indexOf(':'); if (c < 0) continue;
      const head = l.slice(0, c).toUpperCase(), key = head.split(';')[0].replace(/^.*\./, ''), raw = l.slice(c + 1), v = /QUOTED-PRINTABLE/.test(head) ? qp(raw) : raw;
      if (key === 'FN') fn = un(v); else if (key === 'N') n = v.split(/(?<!\\);/).slice(0, 2).map(un).join(''); else if (key === 'TEL') tel.push(v.replace(/^tel:/i, ''));
    }
    return { name: fn || n, phone: best(tel) };
  }).filter(c => c.name || c.phone);
}
// 카톡에서 복사한 글: 한 줄에 이름과 번호가 같이 있거나, 이름 다음 줄에 번호가 있거나
export function fromText(text) {
  const out = []; let name = '';
  for (const line of text.split(/\r?\n/)) {
    const m = /(?<!\d)(?:\+|0)[\d\s().-]{7,}\d/.exec(line) || /\d[\d\s().-]{6,}\d/.exec(line); // 이름 끝의 숫자를 번호로 읽지 않게 0이나 +로 시작하는 것부터
    const rest = (m ? line.replace(m[0], ' ') : line).replace(/휴대폰|휴대전화|핸드폰|전화번호|전화|연락처|이름|성명|mobile|phone|name|tel/gi, ' ').replace(/[\[\](){}:,;/|·•\-–"']/g, ' ').replace(/^\s*\d+[.)]?\s+/, '').replace(/\s+/g, ' ').trim();
    if (m) { out.push({ name: rest || name, phone: phone(m[0]) }); name = ''; } else if (rest) name = rest;
  }
  return out;
}
// 이미 있는 사람이면 그 사람을 쓰고 빈 번호만 채운다. 이름이 같아도 번호가 다르면 다른 사람
export function mergePerson(people, c, uid) {
  const has = p => p.phone && p.phone !== '예시';
  let p = c.phone && people.find(x => has(x) && phone(x.phone) === c.phone);
  if (!p && c.name) p = people.find(x => x.name === c.name && (!has(x) || !c.phone));
  if (!p) people.push(p = { id: uid(), name: c.name || '이름 없음', en: '', phone: '' });
  if (c.phone && !has(p)) p.phone = c.phone;
  return p;
}
