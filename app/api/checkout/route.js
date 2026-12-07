import { route, ok, fail, currentStudent } from '@/lib/api';
import { checkOut } from '@/lib/logic';
import { clearStudentCookie } from '@/lib/auth';

export const POST = route(async () => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  await checkOut(s.id);
  await clearStudentCookie();
  return ok({ ok: true });
});
