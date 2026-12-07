import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { update } from '@/lib/store';
import { CHARACTERS } from '@/lib/config';

// 첫 입장 설정: 캐릭터, 부를 이름, 목표 한 문장
export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { character, display_name, goal } = await body(req);
  if (!CHARACTERS.some((c) => c.id === character)) return fail('캐릭터를 골라 주세요');
  const name = String(display_name || '').trim().slice(0, 12);
  const g = String(goal || '').trim().slice(0, 80);
  if (!name) return fail('이름을 적어 주세요');
  if (!g) return fail('목표 한 문장을 적어 주세요');
  await update('students', s.id, { character, display_name: name, goal: g });
  return ok({ ok: true });
});
