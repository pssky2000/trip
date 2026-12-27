// 정리표를 저절로 맞춘다: 기록이 바뀌고 서버까지 올라간 뒤 잠잠해지면, 지금 보는 여행의 표를 다시 쓴다.
// 내용이 그대로면 보내지 않는다. 총무 폰과 컴퓨터에서만 돈다
export const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
export const QUIET = 20000;
/** env: {ready() 지금 보내도 되나, id() 여행 번호, tabs(when) 표, stamp() 만든 때, send(id, tabs), get(id), put(id, 표시), clock()} */
export function maker(env) {
  let seen = '', since = 0, busy = false, wait = 0, hold = 0;
  const sign = () => hash(JSON.stringify(env.tabs('')));
  async function make() { const id = env.id(), s = sign(), r = await env.send(id, env.tabs(env.stamp())); env.put(id, s); return r; }
  return {
    make,
    async tick() {
      const t = env.clock(); if (busy || t < hold || !env.ready()) return false;
      const id = env.id(), s = sign(); if (env.get(id) === s) return false;
      if (seen !== id + s) { seen = id + s; since = t; return false; }
      if (t - since < QUIET) return false;
      busy = true; try { await make(); wait = 0; return true; } catch (e) { wait = Math.min(1800000, (wait || 60000) * 2); hold = env.clock() + wait; console.warn('정리표', e.message); return false; } finally { busy = false; }
    },
  };
}
