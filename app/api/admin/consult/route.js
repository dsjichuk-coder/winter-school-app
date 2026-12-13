import { route, ok, fail, body, requireAdmin } from '@/lib/api';
import { one, update } from '@/lib/store';
import { teacher } from '@/lib/lectures';

export const dynamic = 'force-dynamic';

// 학생 한 명의 상담 기록 (초기 상담지 + 고른 인강)
export const GET = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const id = new URL(req.url).searchParams.get('id');
  const s = id && await one('students', { eq: { id } });
  if (!s) return fail('학생을 찾을 수 없습니다', 404);
  return ok({ consult: s.consult || {} });
});

const clip = (v, n = 2000) => String(v ?? '').slice(0, n);

export const POST = route(async (req) => {
  if (!(await requireAdmin())) return fail('관리자 로그인이 필요합니다', 401);
  const b = await body(req);
  const s = b.id && await one('students', { eq: { id: b.id } });
  if (!s) return fail('학생을 찾을 수 없습니다', 404);
  const cur = s.consult || {};
  const next = { ...cur };
  if (b.intake) {
    const it = {};
    for (const [k, v] of Object.entries(b.intake)) {
      if (v && typeof v === 'object') it[k] = Object.fromEntries(Object.entries(v).map(([a, x]) => [a, clip(x, 200)]));
      else it[k] = clip(v);
    }
    next.intake = it;
  }
  if (b.picks) {
    if (!Array.isArray(b.picks)) return fail('인강 목록 형식 오류');
    next.picks = b.picks.filter((p) => teacher(p.teacherId)).slice(0, 20).map((p) => ({
      teacherId: p.teacherId, lecture: clip(p.lecture, 200), when: clip(p.when, 100), note: clip(p.note, 500),
    }));
  }
  next.updated_at = new Date().toISOString();
  await update('students', s.id, { consult: next });
  return ok({ consult: next });
});
