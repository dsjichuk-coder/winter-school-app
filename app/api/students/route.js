import { route, ok } from '@/lib/api';
import { list, DEMO } from '@/lib/store';
import { todayStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
// 태블릿 첫 화면: 학생 이름 목록(PIN 등 민감 정보 제외)
export const GET = route(async () => {
  const [students, atts] = await Promise.all([
    list('students', { eq: { active: true }, order: ['seat', 'asc'] }),
    list('attendance', { eq: { date: todayStr() } }),
  ]);
  return ok({
    demo: DEMO,
    students: students.map((s) => {
      const a = atts.find((x) => x.student_id === s.id);
      return { id: s.id, name: s.name, seat: s.seat, status: a ? (a.check_out ? 'out' : 'in') : 'none' };
    }),
  });
});
