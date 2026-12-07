import { NextResponse } from 'next/server';
import { studentId, isAdmin, clearStudentCookie } from './auth';
import { one } from './store';
import { todayStr } from './config';

export const ok = (data = {}) => NextResponse.json(data);
export const fail = (msg, status = 400) => NextResponse.json({ error: msg }, { status });

export function route(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e.status && e.status < 500) return fail(e.message, e.status);
      console.error(e);
      return fail('서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.', 500);
    }
  };
}

export async function body(req) {
  try { return await req.json(); } catch { return {}; }
}

export async function currentStudent() {
  const id = await studentId();
  if (!id) return null;
  const s = await one('students', { eq: { id } });
  if (!s || !s.active) return null;
  // 오늘 등원 상태일 때만 (전날 켜둔 태블릿, 하원 후 재사용 차단)
  const att = await one('attendance', { eq: { student_id: id, date: todayStr() } });
  if (!att || att.check_out) { await clearStudentCookie(); return null; }
  return s;
}

export async function requireAdmin() {
  return isAdmin();
}
