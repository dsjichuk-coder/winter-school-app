'use client';
import { api } from './client';

// 인터넷이 끊긴 상태에서 '공부 끝'을 누르면 누른 시각을 기기에 저장해 두고,
// 연결되면 그 시각으로 서버에 기록합니다. (끊긴 동안 시간이 더 쌓이지 않게)
const KEY = 'ws_pending_stop';

export function getPendingStop() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
export function setPendingStop(v) {
  try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {}
}
let flushing = null;
export function flushPendingStop() {
  const p = getPendingStop();
  if (!p) return Promise.resolve(null);
  if (flushing) return flushing;
  flushing = api('/api/timer/stop', { at: p.at })
    .then((r) => { setPendingStop(null); return r.session || null; })
    .catch((e) => { if (e.status === 401 || e.status === 400) setPendingStop(null); return null; })
    .finally(() => { flushing = null; });
  return flushing;
}
