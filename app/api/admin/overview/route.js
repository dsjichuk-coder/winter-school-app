import { route, ok, fail, requireAdmin } from '@/lib/api';
import { list, DEMO } from '@/lib/store';
import { dayDetail, monthTotals, loadMonth, sessionSeconds, publicStudent, getPeriod } from '@/lib/logic';
import { todayStr, monthStr, isTestStudent } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const date = new URL(req.url).searchParams.get('date') || todayStr();
  const [students, pre] = await Promise.all([
    list('students', { eq: { active: true }, order: ['seat', 'asc'] }),
    loadMonth(date.slice(0, 7)),
  ]);
  const rows = await Promise.all(students.filter((s) => !s.name.startsWith('__')).map(async (s) => {
    const [day, month] = await Promise.all([dayDetail(s, date, pre), monthTotals(s.id, date.slice(0, 7), pre)]);
    const planned = day.slots.filter((x) => x.plan && (x.plan.subject || x.plan.material)).length;
    return { student: publicStudent(s), ...day, month, planned };
  }));
  const test = new Set(students.filter(isTestStudent).map((s) => s.id));
  rows.sort((a, b) => (test.has(a.student.id) ? 1 : 0) - (test.has(b.student.id) ? 1 : 0));
  const present = new Set(pre.atts.filter((a) => a.date === date && !test.has(a.student_id)).map((a) => a.student_id));
  const todaySec = pre.sessions.filter((x) => x.date === date && present.has(x.student_id)).reduce((a, x) => a + sessionSeconds(x), 0);
  const classAvg = present.size ? Math.round(todaySec / present.size) : null;
  const notices = await list('notices', { gte: { date: todayStr(new Date(Date.now() - 3 * 86400000)) }, order: ['created_at', 'desc'] });
  const pendingQ = (await list('questions', { eq: { status: 'pending' } })).length;
  return ok({
    demo: DEMO, date, month: monthStr(), classAvg, rows,
    notices: notices.map((n) => ({ ...n, student: publicStudent(students.find((s) => s.id === n.student_id)) })).filter((n) => n.student && !test.has(n.student_id)),
    pendingQ,
    period: await getPeriod(),
  });
});
