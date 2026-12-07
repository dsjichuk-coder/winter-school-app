'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './client';

// 학생 화면 공통: /api/me 주기적 조회, 서버 시각 보정
export function useMe({ needProfile = true, every = 30000 } = {}) {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [skew, setSkew] = useState(0);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    try {
      const r = await api('/api/me');
      if (needProfile && (!r.student.character || !r.student.goal || !Object.keys(r.student.goals || {}).length)) { router.replace('/s/setup'); return; }
      setD(r);
      setSkew(new Date(r.serverNow).getTime() - Date.now());
    } catch (e) {
      if (e.status === 401) router.replace('/');
      else setErr(e.message);
    }
  }, [router, needProfile]);
  useEffect(() => {
    load();
    const a = setInterval(load, every);
    return () => clearInterval(a);
  }, [load, every]);
  return { d, load, skew, err, setErr };
}

export function useTick() {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const b = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(b); }, []);
  return t;
}
