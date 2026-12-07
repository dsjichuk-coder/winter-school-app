// 비밀번호·PIN 연속 실패 잠금
import { one, insert, update } from './store';

export const MAX_FAILS = 5;
export const LOCK_MIN = 10;

export function lockedMsg(until) {
  const min = Math.max(1, Math.ceil((new Date(until) - Date.now()) / 60000));
  return `여러 번 틀려서 잠겼습니다. ${min}분 뒤 다시 시도하거나 크쌤에게 말해 주세요.`;
}

// 관리자 로그인용 (학생 PIN은 students 행에 직접 기록)
export async function guardCheck(key) {
  const g = await one('guards', { eq: { key } });
  if (g?.locked_until && new Date(g.locked_until) > new Date()) return { locked: g.locked_until };
  return { g };
}
export async function guardFail(key, g) {
  const fails = (g?.fails || 0) + 1;
  const patch = fails >= MAX_FAILS
    ? { fails: 0, locked_until: new Date(Date.now() + LOCK_MIN * 60000).toISOString() }
    : { fails };
  if (g) await update('guards', g.id, patch);
  else await insert('guards', { key, ...patch });
  return MAX_FAILS - fails;
}
export async function guardReset(g) {
  if (g && (g.fails || g.locked_until)) await update('guards', g.id, { fails: 0, locked_until: null });
}
