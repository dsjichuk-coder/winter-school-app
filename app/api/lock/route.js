import { route, ok } from '@/lib/api';
import { clearStudentCookie } from '@/lib/auth';

// 하원 없이 첫 화면으로(자리 비움, 다른 학생 로그인)
export const POST = route(async () => {
  await clearStudentCookie();
  return ok({ ok: true });
});
