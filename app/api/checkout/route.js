import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { checkOut } from '@/lib/logic';
import { one, update } from '@/lib/store';
import { todayStr } from '@/lib/config';
import { clearStudentCookie } from '@/lib/auth';

// 하원: 오늘 느낀 점 한 문장을 남기고 끝
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const r = String((await body(req)).reflection || '').trim().slice(0, 120);
  if (!r) return fail('오늘 느낀 점을 한 문장으로 적어 주세요');
  const att = await one('attendance', { eq: { student_id: s.id, date: todayStr() } });
  if (att) await update('attendance', att.id, { reflection: r });
  await checkOut(s.id);
  await clearStudentCookie();
  return ok({ ok: true });
});
