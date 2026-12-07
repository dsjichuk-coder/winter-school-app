import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { one, insert, update } from '@/lib/store';
import { todayStr } from '@/lib/config';

export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { slot, subject = '', material = '', range_text = '' } = await body(req);
  const date = todayStr();
  const row = { subject: String(subject).slice(0, 20), material: String(material).slice(0, 60), range_text: String(range_text).slice(0, 80) };
  const ex = await one('plans', { eq: { student_id: s.id, date, slot: Number(slot) } });
  const plan = ex ? await update('plans', ex.id, row) : await insert('plans', { student_id: s.id, date, slot: Number(slot), ...row });
  return ok({ plan });
});
