import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { one, insert, update } from '@/lib/store';
import { todayStr } from '@/lib/config';

export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { slot, subject = '', material = '', range_text = '', curriculum_id = null, amount = null } = await body(req);
  let cid = null, mat = String(material).slice(0, 60);
  if (curriculum_id) {
    const it = await one('curriculum', { eq: { id: curriculum_id, student_id: s.id } });
    if (it) { cid = it.id; mat = it.title; }
  }
  const amt = cid && Number(amount) > 0 ? Number(amount) : null;
  const date = todayStr();
  const row = { subject: String(subject).slice(0, 20), material: mat, range_text: String(range_text).slice(0, 80), curriculum_id: cid, amount: amt };
  const ex = await one('plans', { eq: { student_id: s.id, date, slot: Number(slot) } });
  const plan = ex ? await update('plans', ex.id, row) : await insert('plans', { student_id: s.id, date, slot: Number(slot), ...row });
  return ok({ plan });
});
