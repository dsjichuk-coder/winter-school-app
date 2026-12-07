import { route, ok, fail, body } from '@/lib/api';
import { one } from '@/lib/store';
import { hashPin, setStudentCookie } from '@/lib/auth';
import { checkIn } from '@/lib/logic';

export const POST = route(async (req) => {
  const { studentId, pin } = await body(req);
  const s = await one('students', { eq: { id: studentId } });
  if (!s || !s.active) return fail('학생을 찾을 수 없습니다', 404);
  if (s.pin_hash !== hashPin(pin)) return fail('PIN이 맞지 않습니다', 401);
  await checkIn(s);
  await setStudentCookie(s.id);
  return ok({ ok: true });
});
