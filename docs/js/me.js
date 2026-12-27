// 누구 화면인지. 총무(기본), 부관리자, 회원. 체험판에서는 총무가 [이 회원 화면 보기]로 바꿔 본다.
// 총무 폰에서 바꿔 보는 것은 보기용이다. 진짜 회원 폰(own)에는 서버가 경비와 남의 서류를 아예 보내지 않는다(서버 view_).
import { S } from './store.js';
let own = '', as = ''; try { as = sessionStorage.getItem('as') || ''; } catch {}
export const setAs = id => { as = id || ''; try { sessionStorage.setItem('as', as); } catch {} };
export const chiefOf = tr => tr.members.some(m => m.id === tr.chief) ? tr.chief : tr.members[0]?.id || '';
export const setOwn = id => { own = id || ''; if (own) setAs(''); };
export const viewing = () => as;
export const meId = () => as || own || chiefOf(S.trip);
export const isChief = () => !as && !own;
export const isMember = () => { const w = as || own; return !!w && S.trip?.sub !== w && S.trip?.chief !== w; };
export const canSee = tr => !(as || own) || tr.members.some(m => m.id === (as || own));
