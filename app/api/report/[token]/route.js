import { route, ok, fail } from '@/lib/api';
import { one } from '@/lib/store';
import { fullReport } from '@/lib/logic';
import { todayStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req, { params }) => {
  const { token } = await params;
  const s = await one('students', { eq: { report_token: token } });
  if (!s) return fail('리포트를 찾을 수 없습니다', 404);
  const date = new URL(req.url).searchParams.get('date') || todayStr();
  const r = await fullReport(s, date);
  const { parent_phone, memo, report_token, ...student } = r.student;
  return ok({ ...r, student });
});
