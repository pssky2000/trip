// 누구 화면인지. 총무(기본), 부관리자, 회원. 체험판에서는 총무가 [이 회원 화면 보기]로 바꿔 본다.
// 여기서 감추는 것은 보기용이다. 서버를 붙일 때 회원 폰에는 경비 자료를 아예 보내지 않아야 한다.
import { S } from './store.js';
let as = ''; try { as = sessionStorage.getItem('as') || ''; } catch {}
export const setAs = id => { as = id || ''; try { sessionStorage.setItem('as', as); } catch {} };
export const chiefOf = tr => tr.members.some(m => m.id === tr.chief) ? tr.chief : tr.members[0]?.id || '';
export const viewing = () => as;
export const meId = () => as || chiefOf(S.trip);
export const isChief = () => !as;
export const isMember = () => !!as && S.trip?.sub !== as;
export const canSee = tr => !as || tr.members.some(m => m.id === as);
