import { route, ok, fail, currentStudent } from '@/lib/api';
import { list, DEMO } from '@/lib/store';
import { nowMs } from '@/lib/config';
import { closeExpired, dayDetail, monthTotals, publicStudent, curriculumProgress, getPeriod, latestNote } from '@/lib/logic';

export const dynamic = 'force-dynamic';
export const GET = route(async () => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  await closeExpired(s.id);
  const [day, month, questions, progress, period, note] = await Promise.all([
    dayDetail(s),
    monthTotals(s.id),
    list('questions', { eq: { student_id: s.id }, order: ['created_at', 'desc'], limit: 20 }),
    curriculumProgress(s.id),
    getPeriod(),
    latestNote(s.id),
  ]);
  return ok({ demo: DEMO, student: publicStudent(s), ...day, month, questions, curriculum: progress.items, curriculumPct: progress.totalPct, period, note, serverNow: new Date(nowMs()).toISOString() });
});
