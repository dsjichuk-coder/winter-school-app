'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './client';
import { flushPendingStop, getPendingStop } from './pending';

// 학생 화면 공통: /api/me 주기적 조회, 서버 시각 보정
export function useMe({ needProfile = true, every = 30000 } = {}) {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [skew, setSkew] = useState(0);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    // 이 탭에서 PIN으로 들어온 게 아니면(창을 닫았다 다시 연 경우 등) 첫 화면으로
    let inTab = true;
    try { inTab = sessionStorage.getItem('ws_in') === '1'; } catch {}
    if (!inTab) { await api('/api/lock', {}).catch(() => {}); router.replace('/'); return; }
    try {
      if (getPendingStop()) await flushPendingStop();
      const r = await api('/api/me');
      if (needProfile && !r.student.character) { router.replace('/s/setup'); return; }
      // 캐릭터는 처음 한 번만. 목표가 빠졌으면 목표 단계부터
      if (needProfile && (!r.student.goal || !Object.keys(r.student.goals || {}).length)) { router.replace('/s/setup?step=1'); return; }
      setD(r);
      setErr('');
      setSkew(new Date(r.serverNow).getTime() - Date.now());
    } catch (e) {
      if (e.status === 401) router.replace('/');
      else setErr(e.message);
    }
  }, [router, needProfile]);
  useEffect(() => {
    load();
    const a = setInterval(load, every);
    // 인터넷이 다시 연결되거나 화면이 다시 켜지면 바로 최신 상태로
    const onBack = () => { if (document.visibilityState !== 'hidden') load(); };
    window.addEventListener('online', onBack);
    document.addEventListener('visibilitychange', onBack);
    return () => { clearInterval(a); window.removeEventListener('online', onBack); document.removeEventListener('visibilitychange', onBack); };
  }, [load, every]);
  return { d, load, skew, err, setErr };
}

export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    f();
    window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return on;
}

export function useTick() {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const b = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(b); }, []);
  return t;
}
