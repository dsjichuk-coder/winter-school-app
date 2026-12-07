import { route, ok, fail } from '@/lib/api';
import { insert, update, list, one } from '@/lib/store';

export const dynamic = 'force-dynamic';
// 배포 후 DB 읽기·쓰기 점검용. ?key=CRON_SECRET 필요. '__selftest' 학생(비활성)을 만들거나 재사용.
export const GET = route(async (req) => {
  const key = new URL(req.url).searchParams.get('key');
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) return fail('unauthorized', 401);
  const t0 = Date.now();
  let s = await one('students', { eq: { name: '__selftest' } });
  if (!s) s = await insert('students', { name: '__selftest', pin_hash: 'x', report_token: 'selftest-' + t0, active: false });
  const u = await update('students', s.id, { memo: 'checked ' + new Date().toISOString() });
  const q = await insert('questions', { student_id: s.id, question: 'selftest', status: 'answered' });
  const im = await insert('question_images', { question_id: q.id, data: 'data:image/png;base64,AA==' });
  const cu = await insert('curriculum', { student_id: s.id, subject: '수학', title: 'selftest', total: 1, active: false });
  const qs = await list('questions', { eq: { student_id: s.id }, order: ['created_at', 'desc'], limit: 1 });
  return ok({ insertOk: !!s.id, updateOk: u.memo.startsWith('checked'), listOk: qs[0]?.id === q.id, imageOk: !!im.id, curriculumOk: !!cu.id, ms: Date.now() - t0 });
});
