import { NextResponse } from 'next/server';
import { studentId, isAdmin } from './auth';
import { one } from './store';

export const ok = (data = {}) => NextResponse.json(data);
export const fail = (msg, status = 400) => NextResponse.json({ error: msg }, { status });

export function route(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      console.error(e);
      return fail(e.message || '서버 오류', 500);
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
  return s && s.active ? s : null;
}

export async function requireAdmin() {
  return isAdmin();
}
