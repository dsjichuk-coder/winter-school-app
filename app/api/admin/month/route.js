import { route, ok, fail, requireAdmin } from '@/lib/api';
import { list } from '@/lib/store';
import { monthTotals, publicStudent } from '@/lib/logic';
import { monthStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const ym = new URL(req.url).searchParams.get('ym') || monthStr();
  const students = await list('students', { order: ['seat', 'asc'] });
  const rows = await Promise.all(students.map(async (s) => ({ student: publicStudent(s), ...(await monthTotals(s.id, ym)) })));
  return ok({ ym, rows: rows.filter((r) => !r.student.name.startsWith('__') && (r.student.active || r.total > 0)) });
});
