import { route, ok, fail, body, requireAdmin } from '@/lib/api';
import { list, one, insert, update } from '@/lib/store';
import { hashPin, newToken } from '@/lib/auth';
import { publicStudent } from '@/lib/logic';

export const dynamic = 'force-dynamic';
export const GET = route(async () => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const rows = await list('students', { order: ['seat', 'asc'] });
  return ok({ students: rows.filter((s) => !s.name.startsWith('__')).map(publicStudent) });
});

export const POST = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const b = await body(req);
  const fields = {
    name: String(b.name || '').trim(),
    grade: b.grade || '',
    school: b.school || '',
    seat: b.seat ? Number(b.seat) : null,
    parent_name: b.parent_name || '',
    parent_phone: b.parent_phone || '',
    daily_goal_hours: b.daily_goal_hours ? Number(b.daily_goal_hours) : 5,
    memo: b.memo || '',
    active: b.active !== false,
    pin_fails: 0,
    pin_locked_until: null, // 저장하면 PIN 잠금도 풀림
  };
  if (!fields.name) return fail('이름을 입력해 주세요');
  if (b.pin && !/^\d{4}$/.test(String(b.pin))) return fail('PIN은 숫자 4자리입니다');
  if (b.pin) fields.pin_hash = hashPin(b.pin);
  let s;
  if (b.id) {
    if (b.resetToken) fields.report_token = newToken();
    s = await update('students', b.id, fields);
  } else {
    if (!b.pin) return fail('새 학생은 PIN이 필요합니다');
    s = await insert('students', { ...fields, report_token: newToken() });
  }
  return ok({ student: publicStudent(s) });
});
