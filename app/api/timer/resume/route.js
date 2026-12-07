import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { list, one, update } from '@/lib/store';
import { currentSlot, nowMs, todayStr } from '@/lib/config';

// 잘못 누른 '공부 끝': 같은 칸 시간 안이고 끈 지 3분 이내면 다시 켬 (시작 시각 그대로라 끊긴 시간 없음)
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { sessionId } = await body(req);
  const ss = await one('sessions', { eq: { id: sessionId, student_id: s.id } });
  if (!ss || !ss.ended_at) return fail('되돌릴 기록이 없어요');
  const cur = currentSlot();
  if (!cur || cur.no !== ss.slot || ss.date !== todayStr()) return fail('이 칸 시간이 지나서 되돌릴 수 없어요');
  if (nowMs() - new Date(ss.ended_at).getTime() > 3 * 60e3) return fail('끈 지 3분이 지나서 되돌릴 수 없어요. 새로 시작해 주세요.');
  const running = await list('sessions', { eq: { student_id: s.id }, isNull: { ended_at: true } });
  if (running.length) return fail('이미 켜진 타이머가 있어요');
  return ok({ session: await update('sessions', ss.id, { ended_at: null, seconds: null, completion: null }) });
});
