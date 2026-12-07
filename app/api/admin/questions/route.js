import { route, ok, fail, body, requireAdmin } from '@/lib/api';
import { list, update } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const GET = route(async () => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const [qs, students] = await Promise.all([list('questions', { order: ['created_at', 'desc'], limit: 200 }), list('students', {})]);
  return ok({ questions: qs.map((q) => ({ ...q, student_name: students.find((s) => s.id === q.student_id)?.name || '?' })) });
});
export const POST = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const { id, answer } = await body(req);
  return ok({ question: await update('questions', id, { answer, answered_by: 'teacher', status: 'answered', answered_at: new Date().toISOString() }) });
});
