'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export default function Kiosk() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [pick, setPick] = useState(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [now, setNow] = useState(null);

  useEffect(() => {
    // 첫 화면에 오면 항상 로그아웃 상태로 (다시 들어가려면 PIN)
    api('/api/lock', {}).catch(() => {});
    try { sessionStorage.removeItem('ws_in'); } catch {}
    const load = () => api('/api/students').then(setData).catch((e) => setErr(e.message));
    load();
    const t = setInterval(load, 30000);
    const c = setInterval(() => setNow(new Date()), 1000);
    setNow(new Date());
    return () => { clearInterval(t); clearInterval(c); };
  }, [router]);

  async function press(d) {
    if (d === 'del') return setPin(pin.slice(0, -1));
    const p = (pin + d).slice(0, 4);
    setPin(p);
    if (p.length === 4) {
      try {
        await api('/api/login', { studentId: pick.id, pin: p });
        try { sessionStorage.setItem('ws_in', '1'); } catch {}
        router.push('/s');
      } catch (e) {
        setErr(e.message);
        setPin('');
      }
    }
  }

  const time = now ? now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }) : '';
  return (
    <div>
      {data?.demo && <div className="demo">데모 모드 · 모든 학생 PIN 1234 · 관리자 비밀번호 0000</div>}
      <div className="kiosk">
        <div className="row between">
          <div>
            <h1 style={{ fontSize: 34 }}>크쌤 윈터스쿨</h1>
            <div className="muted" style={{ marginTop: 6 }}>이름을 눌러 등원하세요. 휴대폰은 먼저 제출!</div>
          </div>
          <div style={{ fontSize: 40, fontWeight: 800 }}>{time}</div>
        </div>
        {!data && !err && <div className="muted">불러오는 중…</div>}
        {err && !pick && <div className="err">{err}</div>}
        <div className="names">
          {data?.students.map((s) => (
            <button key={s.id} className="name-btn" onClick={() => { setPick(s); setPin(''); setErr(''); }}>
              {s.name}
              <small>
                {s.seat ? `${s.seat}번 자리 · ` : ''}
                {s.status === 'in' ? '등원 중' : s.status === 'out' ? '하원' : '미등원'}
              </small>
            </button>
          ))}
        </div>
        {data && !data.students.length && <div className="card muted">등록된 학생이 없습니다. 관리자 화면에서 학생을 추가해 주세요.</div>}
        <div className="muted" style={{ marginTop: 'auto', fontSize: 13 }}>
          <a href="/admin" style={{ color: 'inherit' }}>관리자</a>
        </div>
      </div>

      {pick && (
        <div className="overlay" onClick={() => setPick(null)}>
          <div className="modal" style={{ maxWidth: 380, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <h2>{pick.name}</h2>
            <div className="muted" style={{ marginTop: 6 }}>PIN 4자리를 입력하세요</div>
            <div className="pindots">{[0, 1, 2, 3].map((i) => <span key={i} className={pin.length > i ? 'on' : ''} />)}</div>
            {err && <div className="err" style={{ marginBottom: 10 }}>{err}</div>}
            <div className="pinpad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} onClick={() => press(d)}>{d}</button>)}
              <button onClick={() => setPick(null)} style={{ fontSize: 16 }}>취소</button>
              <button onClick={() => press('0')}>0</button>
              <button onClick={() => press('del')} style={{ fontSize: 16 }}>지우기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
