'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { fmtDur } from '@/lib/config';

// 하원: 오늘 느낀 점 한 문장
export default function CheckoutModal({ todayTotal, dayGoal, unrated, onRate, onClose }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    try { await api('/api/checkout', { reflection: text }); router.replace('/'); } catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>오늘 하루 마무리</h2>
        <p className="muted" style={{ margin: '8px 0 16px' }}>오늘 순공 <b style={{ color: 'var(--text)' }}>{fmtDur(todayTotal)}</b>{dayGoal ? <> · 오늘의 목표 “{dayGoal}”</> : null}</p>
        {unrated > 0 ? (
          <>
            <p className="err">완성도를 안 적은 칸이 {unrated}개 있어요. 먼저 입력해 주세요.</p>
            <div className="row"><button className="ghost grow" onClick={onClose}>취소</button><button className="primary grow" onClick={onRate}>완성도 입력하기</button></div>
          </>
        ) : (
          <>
            <label style={{ fontWeight: 700 }}>오늘 느낀 점 한 문장</label>
            <textarea className="sentence" rows={2} maxLength={120} autoFocus placeholder="예: 수학 오답은 끝냈고, 영어 단어는 내일 더 해야겠다." value={text} onChange={(e) => setText(e.target.value)} style={{ marginTop: 8 }} />
            {err && <div className="err" style={{ marginTop: 8 }}>{err}</div>}
            <p className="muted" style={{ fontSize: 14 }}>켜져 있는 타이머는 멈추고, 오늘 기록이 학부모님 리포트로 정리됩니다. 휴대폰 챙기세요.</p>
            <div className="row"><button className="ghost grow" onClick={onClose}>취소</button><button className="dark grow" disabled={busy || !text.trim()} onClick={go}>하원하기</button></div>
          </>
        )}
      </div>
    </div>
  );
}
