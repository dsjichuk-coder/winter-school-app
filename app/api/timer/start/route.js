import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { startTimer } from '@/lib/logic';

export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { slot } = await body(req);
  return ok({ session: await startTimer(s.id, Number(slot)) });
});
