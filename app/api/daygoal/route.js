import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { one, update } from '@/lib/store';
import { todayStr } from '@/lib/config';

// 오늘 시작할 때 목표 한 문장
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const g = String((await body(req)).day_goal || '').trim().slice(0, 80);
  if (!g) return fail('오늘의 목표를 한 문장으로 적어 주세요');
  const att = await one('attendance', { eq: { student_id: s.id, date: todayStr() } });
  await update('attendance', att.id, { day_goal: g });
  return ok({ ok: true });
});
