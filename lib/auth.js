import crypto from 'crypto';
import { cookies } from 'next/headers';
import { DEMO } from './store';

const SECRET = process.env.SESSION_SECRET || 'demo-secret-change-me';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || (DEMO ? '0000' : null);

function sign(v) {
  const mac = crypto.createHmac('sha256', SECRET).update(v).digest('base64url');
  return `${v}.${mac}`;
}
function unsign(s) {
  if (!s) return null;
  const i = s.lastIndexOf('.');
  const v = s.slice(0, i);
  return sign(v) === s ? v : null;
}
export function hashPin(pin) {
  return crypto.createHmac('sha256', SECRET).update('pin:' + String(pin)).digest('hex');
}
export function newToken() {
  return crypto.randomBytes(12).toString('base64url');
}

const opts = { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' };

export async function setStudentCookie(id) {
  // 브라우저를 닫으면 사라지는 세션 쿠키 + 16시간 유효
  (await cookies()).set('ws_s', sign(`s:${id}:${Date.now()}`), opts);
}
export async function clearStudentCookie() {
  (await cookies()).delete('ws_s');
}
export async function studentId() {
  const v = unsign((await cookies()).get('ws_s')?.value);
  if (!v?.startsWith('s:')) return null;
  const [, id, ts] = v.split(':');
  if (!ts || Date.now() - Number(ts) > 16 * 3600e3) return null;
  return id;
}
export async function setAdminCookie() {
  (await cookies()).set('ws_a', sign('admin'), { ...opts, maxAge: 60 * 60 * 24 * 30 });
}
export async function isAdmin() {
  return unsign((await cookies()).get('ws_a')?.value) === 'admin';
}
