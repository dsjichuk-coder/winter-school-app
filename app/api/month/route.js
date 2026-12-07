import { route, ok, fail, currentStudent } from '@/lib/api';
import { monthView, publicStudent } from '@/lib/logic';
import { monthStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const ym = new URL(req.url).searchParams.get('ym');
  const v = await monthView(s, /^\d{4}-\d{2}$/.test(ym || '') ? ym : monthStr());
  return ok({ student: publicStudent(s), ...v, today: new Date().toISOString() });
});
