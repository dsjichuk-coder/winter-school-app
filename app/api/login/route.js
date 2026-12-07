import { route, ok, fail, body } from '@/lib/api';
import { one, update } from '@/lib/store';
import { hashPin, setStudentCookie } from '@/lib/auth';
import { checkIn } from '@/lib/logic';
import { MAX_FAILS, LOCK_MIN, lockedMsg } from '@/lib/guard';

export const POST = route(async (req) => {
  const { studentId, pin } = await body(req);
  const s = await one('students', { eq: { id: studentId } });
  if (!s || !s.active) return fail('학생을 찾을 수 없습니다', 404);
  if (s.pin_locked_until && new Date(s.pin_locked_until) > new Date()) return fail(lockedMsg(s.pin_locked_until), 429);
  if (s.pin_hash !== hashPin(pin)) {
    const fails = (s.pin_fails || 0) + 1;
    if (fails >= MAX_FAILS) {
      await update('students', s.id, { pin_fails: 0, pin_locked_until: new Date(Date.now() + LOCK_MIN * 60000).toISOString() });
      return fail(`PIN을 ${MAX_FAILS}번 틀려 ${LOCK_MIN}분간 잠깁니다. 크쌤에게 말해 주세요.`, 429);
    }
    await update('students', s.id, { pin_fails: fails });
    return fail(`PIN이 맞지 않습니다 (${MAX_FAILS - fails}번 남음)`, 401);
  }
  if (s.pin_fails || s.pin_locked_until) await update('students', s.id, { pin_fails: 0, pin_locked_until: null });
  await checkIn(s);
  await setStudentCookie(s.id);
  return ok({ ok: true });
});
