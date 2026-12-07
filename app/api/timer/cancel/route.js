import { route, ok, fail, currentStudent } from '@/lib/api';
import { list, update } from '@/lib/store';

// 잘못 누른 시작: 켜져 있는 타이머를 기록 없이 지움 (slot 0 = 취소된 기록, 어디에도 집계 안 됨)
export const POST = route(async () => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const running = await list('sessions', { eq: { student_id: s.id }, isNull: { ended_at: true } });
  if (!running.length) return fail('켜진 타이머가 없어요');
  for (const r of running) await update('sessions', r.id, { slot: 0, seconds: 0, ended_at: r.started_at, completion: null });
  return ok({ canceled: running.length });
});
