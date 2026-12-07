'use client';
export async function api(path, data) {
  let res;
  try {
    res = await fetch(path, data === undefined ? { cache: 'no-store' } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
  } catch {
    throw new Error('인터넷 연결을 확인해 주세요. 잠시 후 자동으로 다시 시도합니다.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(json.error || '오류가 발생했습니다'); e.status = res.status; throw e; }
  return json;
}
