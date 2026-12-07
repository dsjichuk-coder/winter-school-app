import { route, ok, fail, body, requireAdmin } from '@/lib/api';
import { one, update } from '@/lib/store';
import { fullReport } from '@/lib/logic';

export const dynamic = 'force-dynamic';
// 공유할 리포트 데이터 조회
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const id = new URL(req.url).searchParams.get('id');
  const n = await one('notices', { eq: { id } });
  if (!n) return fail('알림을 찾을 수 없습니다', 404);
  const s = await one('students', { eq: { id: n.student_id } });
  return ok({ notice: n, report: await fullReport(s, n.date) });
});
// 보냄 표시
export const POST = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const { id, sent = true } = await body(req);
  return ok({ notice: await update('notices', id, { sent_at: sent ? new Date().toISOString() : null }) });
});
