import { route, ok, fail, currentStudent } from '@/lib/api';
import { list, DEMO } from '@/lib/store';
import { dayDetail, monthTotals, publicStudent } from '@/lib/logic';

export const dynamic = 'force-dynamic';
export const GET = route(async () => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const [day, month, questions] = await Promise.all([
    dayDetail(s),
    monthTotals(s.id),
    list('questions', { eq: { student_id: s.id }, order: ['created_at', 'desc'], limit: 20 }),
  ]);
  return ok({ demo: DEMO, student: publicStudent(s), ...day, month, questions, serverNow: new Date().toISOString() });
});
