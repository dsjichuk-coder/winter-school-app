import { route, ok, fail, requireAdmin } from '@/lib/api';
import { list, DEMO } from '@/lib/store';
import { dayDetail, monthTotals, classAverage, publicStudent } from '@/lib/logic';
import { todayStr, monthStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const date = new URL(req.url).searchParams.get('date') || todayStr();
  const students = await list('students', { eq: { active: true }, order: ['seat', 'asc'] });
  const rows = await Promise.all(students.map(async (s) => {
    const [day, month] = await Promise.all([dayDetail(s, date), monthTotals(s.id, date.slice(0, 7))]);
    const planned = day.slots.filter((x) => x.plan && (x.plan.subject || x.plan.material)).length;
    return { student: publicStudent(s), ...day, month, planned };
  }));
  const notices = await list('notices', { gte: { date: todayStr(new Date(Date.now() - 3 * 86400000)) }, order: ['created_at', 'desc'] });
  const pendingQ = (await list('questions', { eq: { status: 'pending' } })).length;
  return ok({
    demo: DEMO, date, month: monthStr(), classAvg: await classAverage(date), rows,
    notices: notices.map((n) => ({ ...n, student: publicStudent(students.find((s) => s.id === n.student_id)) })).filter((n) => n.student),
    pendingQ,
  });
});
