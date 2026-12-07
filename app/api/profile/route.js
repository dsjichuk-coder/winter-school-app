import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { update } from '@/lib/store';
import { CHARACTERS, SUBJECTS } from '@/lib/config';

// 첫 입장 설정(언제든 수정): 캐릭터, 부를 이름, 과목별 목표, 마지막 다짐 한 문장(goal)
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { character, display_name, goals, pledge } = await body(req);
  if (!CHARACTERS.some((c) => c.id === character)) return fail('캐릭터를 골라 주세요');
  const name = String(display_name || '').trim().slice(0, 12);
  if (!name) return fail('이름을 적어 주세요');
  const g = {};
  for (const sub of SUBJECTS) {
    const t = String(goals?.[sub] || '').trim().slice(0, 80);
    if (t) g[sub] = t;
  }
  if (!Object.keys(g).length) return fail('과목 목표를 하나 이상 적어 주세요');
  const p = String(pledge || '').trim().slice(0, 80);
  if (!p) return fail('마지막 다짐을 한 문장 적어 주세요');
  await update('students', s.id, { character, display_name: name, goals: g, goal: p });
  return ok({ ok: true });
});
