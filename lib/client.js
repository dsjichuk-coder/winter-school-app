'use client';
export async function api(path, data) {
  const res = await fetch(path, data === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(json.error || '오류가 발생했습니다'); e.status = res.status; throw e; }
  return json;
}
