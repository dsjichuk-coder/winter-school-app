import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { one, insert, update } from '@/lib/store';
import { SUBJECTS, UNITS } from '@/lib/config';

// 두 달 계획(과목별 교재·강의) 추가·수정·빼기
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { id, subject, title, total, unit, remove } = await body(req);
  if (id) {
    const it = await one('curriculum', { eq: { id, student_id: s.id } });
    if (!it) return fail('항목을 찾을 수 없습니다', 404);
    if (remove) return ok({ item: await update('curriculum', id, { active: false }) });
  }
  if (!SUBJECTS.includes(subject)) return fail('과목을 골라 주세요');
  const t = String(title || '').trim().slice(0, 40);
  const n = Number(total);
  if (!t) return fail('교재·강의 이름을 적어 주세요');
  if (!(n > 0 && n < 100000)) return fail('전체 분량을 숫자로 적어 주세요');
  const row = { subject, title: t, total: n, unit: UNITS.includes(unit) ? unit : '강' };
  const item = id ? await update('curriculum', id, row) : await insert('curriculum', { student_id: s.id, sort: Date.now() % 1e9, ...row });
  return ok({ item });
});
