import { cookies } from 'next/headers';
import { route, ok } from '@/lib/api';
export const POST = route(async () => { (await cookies()).delete('ws_a'); return ok({ ok: true }); });
