import { route, ok, fail, body } from '@/lib/api';
import { DEMO } from '@/lib/store';

// 데모 모드 전용: 테스트를 위해 서버 시계를 옮김. 실서버에서는 404
export const POST = route(async (req) => {
  if (!DEMO) return fail('not found', 404);
  const { at } = await body(req);
  globalThis.__clockOffset = at ? new Date(at).getTime() - Date.now() : 0;
  return ok({ now: new Date(Date.now() + globalThis.__clockOffset).toISOString() });
});
