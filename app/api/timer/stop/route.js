import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { stopRunning } from '@/lib/logic';
import { COMPLETION_STEPS } from '@/lib/config';
import { one, update } from '@/lib/store';

// completion 없이 부르면 타이머만 멈춤, sessionId+completion이면 완성도 기록
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { completion, sessionId, at } = await body(req);
  if (completion != null && !COMPLETION_STEPS.includes(Number(completion))) return fail('완성도 값 오류');
  if (sessionId) {
    const ss = await one('sessions', { eq: { id: sessionId, student_id: s.id } });
    if (!ss) return fail('기록을 찾을 수 없습니다', 404);
    return ok({ session: await update('sessions', ss.id, { completion: Number(completion) }) });
  }
  const stopped = await stopRunning(s.id, completion == null ? null : Number(completion), at);
  return ok({ session: stopped[0] || null });
});
