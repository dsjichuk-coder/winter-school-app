import { route, ok, fail, body, requireAdmin } from '@/lib/api';
import { one, update } from '@/lib/store';
import { fullReport, checkIn, checkOut, closeDay, setPeriod, getPeriod, creditClass } from '@/lib/logic';
import { todayStr } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const u = new URL(req.url).searchParams;
  const s = await one('students', { eq: { id: u.get('studentId') } });
  if (!s) return fail('학생을 찾을 수 없습니다', 404);
  return ok(await fullReport(s, u.get('date') || todayStr()));
});
// action: checkin | checkout | planCheck | closeDay
export const POST = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const { studentId, action, sessionId, minutes, completion, date, note, start, end, from, to, kind } = await body(req);
  if (action === 'closeDay') return ok(await closeDay());
  if (action === 'period') {
    const re = /^\d{4}-\d{2}-\d{2}$/;
    if (!re.test(start || '') || !re.test(end || '') || start > end) return fail('시작일과 종료일을 확인해 주세요');
    await setPeriod(start, end);
    return ok({ period: await getPeriod() });
  }
  if (action === 'note') {
    // 크쌤 한 줄 코멘트 (학생 화면·학부모 리포트에 표시)
    const att = await one('attendance', { eq: { student_id: studentId, date: date || todayStr() } });
    if (!att) return fail('그날 출석 기록이 없습니다');
    await update('attendance', att.id, { coach_note: String(note || '').trim().slice(0, 120) || null });
    return ok({ ok: true });
  }
  if (action === 'credit') {
    // 특강·정규 수업 출석 → 그 시간을 순공으로 인정 (1시간 단위)
    if (!(Number(from) >= 8 && Number(to) <= 20 && Number(from) < Number(to))) return fail('시간을 확인해 주세요');
    return ok({ added: await creditClass(studentId, date || todayStr(), from, to, kind) });
  }
  if (action === 'editSession') {
    // 크쌤이 기록 보정: 끄는 걸 잊은 타이머, 잘못 누른 기록 등 (0분이면 사실상 삭제)
    const ss = await one('sessions', { eq: { id: sessionId } });
    if (!ss) return fail('기록을 찾을 수 없습니다', 404);
    const m = Math.max(0, Math.min(180, Number(minutes) || 0));
    const patch = { seconds: Math.round(m * 60), ended_at: ss.ended_at || new Date().toISOString() };
    if (completion !== undefined) patch.completion = completion === null || completion === '' ? null : Number(completion);
    await update('sessions', ss.id, patch);
    return ok({ ok: true });
  }
  const s = await one('students', { eq: { id: studentId } });
  if (!s) return fail('학생을 찾을 수 없습니다', 404);
  if (action === 'checkin') await checkIn(s);
  else if (action === 'checkout') await checkOut(s.id);
  else if (action === 'planCheck') {
    const att = await one('attendance', { eq: { student_id: s.id, date: todayStr() } });
    if (!att) return fail('아직 등원 전입니다');
    await update('attendance', att.id, { plan_checked_at: att.plan_checked_at ? null : new Date().toISOString() });
  } else return fail('알 수 없는 동작');
  return ok({ ok: true });
});
