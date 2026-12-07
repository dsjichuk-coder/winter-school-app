import crypto from 'crypto';
import { route, ok, fail, body } from '@/lib/api';
import { ADMIN_PASSWORD, setAdminCookie } from '@/lib/auth';
import { guardCheck, guardFail, guardReset, lockedMsg } from '@/lib/guard';

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export const POST = route(async (req) => {
  const { password } = await body(req);
  if (!ADMIN_PASSWORD) return fail('ADMIN_PASSWORD 환경변수가 설정되지 않았습니다', 500);
  const { g, locked } = await guardCheck('admin');
  if (locked) return fail(lockedMsg(locked), 429);
  if (!same(password || '', ADMIN_PASSWORD)) {
    const left = await guardFail('admin', g);
    return fail(left > 0 ? `비밀번호가 맞지 않습니다 (${left}번 남음)` : '비밀번호를 여러 번 틀려 10분간 잠깁니다', 401);
  }
  await guardReset(g);
  await setAdminCookie();
  return ok({ ok: true });
});
