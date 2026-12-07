import { route, ok, fail, body } from '@/lib/api';
import { ADMIN_PASSWORD, setAdminCookie } from '@/lib/auth';

export const POST = route(async (req) => {
  const { password } = await body(req);
  if (!ADMIN_PASSWORD) return fail('ADMIN_PASSWORD 환경변수가 설정되지 않았습니다', 500);
  if (password !== ADMIN_PASSWORD) return fail('비밀번호가 맞지 않습니다', 401);
  await setAdminCookie();
  return ok({ ok: true });
});
