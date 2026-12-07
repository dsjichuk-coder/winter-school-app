import { route, ok, fail } from '@/lib/api';
import { closeDay } from '@/lib/logic';

export const dynamic = 'force-dynamic';
// Vercel Cron이 매일 20:10(한국시간)에 호출
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return fail('unauthorized', 401);
  return ok(await closeDay());
});
