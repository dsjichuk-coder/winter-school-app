'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { useMe } from '@/lib/useMe';
import Character from '@/components/Character';
import { CHARACTERS } from '@/lib/config';

// 첫 입장: 캐릭터 고르기 → 이름 → 목표 한 문장
export default function Setup() {
  const router = useRouter();
  const { d } = useMe({ needProfile: false, every: 600000 });
  const [step, setStep] = useState(0);
  const [character, setCharacter] = useState('');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!d) return;
    setCharacter((c) => c || d.student.character || '');
    setName((n) => n || d.student.display_name || d.student.name || '');
    setGoal((g) => g || d.student.goal || '');
  }, [d]);
  if (!d) return <div className="s-wrap muted">불러오는 중…</div>;

  async function save() {
    setBusy(true); setErr('');
    try { await api('/api/profile', { character, display_name: name, goal }); router.replace('/s'); } catch (e) { setErr(e.message); setBusy(false); }
  }
  const editing = !!d.student.goal;
  return (
    <div className="s-wrap" style={{ maxWidth: 820 }}>
      <div className="row between" style={{ marginBottom: 18 }}>
        <div className="muted">{step + 1} / 2</div>
        {editing && <button className="back" onClick={() => router.replace('/s')}>닫기</button>}
      </div>
      {step === 0 ? (
        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ fontSize: 30 }}>윈터스쿨 동안 함께할 캐릭터를 골라 주세요</h1>
          <p className="muted" style={{ margin: '8px 0 22px' }}>내 화면과 기록 곳곳에 이 캐릭터가 나와요.</p>
          <div className="char-grid">
            {CHARACTERS.map((c) => (
              <button key={c.id} className={`char-btn ${character === c.id ? 'on' : ''}`} onClick={() => setCharacter(c.id)}>
                <Character kind={c.id} size={92} />{c.name}
              </button>
            ))}
          </div>
          <button className="dark" style={{ width: '100%', marginTop: 22, padding: 18, fontSize: 18 }} disabled={!character} onClick={() => setStep(1)}>다음</button>
        </div>
      ) : (
        <div className="card" style={{ padding: 28 }}>
          <div className="row" style={{ gap: 18, marginBottom: 22 }}>
            <Character kind={character} size={84} />
            <div>
              <h1 style={{ fontSize: 30 }}>이름과 이번 윈터스쿨 목표를 적어 주세요</h1>
              <p className="muted" style={{ marginTop: 6 }}>목표는 매일 첫 화면에 보여요. 크쌤도 함께 봅니다.</p>
            </div>
          </div>
          <label style={{ fontWeight: 700 }}>내 이름</label>
          <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} style={{ margin: '8px 0 18px', fontSize: 20 }} />
          <label style={{ fontWeight: 700 }}>목표 한 문장</label>
          <textarea className="sentence" rows={2} maxLength={80} placeholder="예: 두 달 동안 수학 개념 2회독, 영어 모의고사 1등급" value={goal} onChange={(e) => setGoal(e.target.value)} style={{ marginTop: 8 }} />
          {err && <div className="err" style={{ marginTop: 10 }}>{err}</div>}
          <div className="row" style={{ marginTop: 22 }}>
            <button className="ghost" onClick={() => setStep(0)}>캐릭터 다시 고르기</button>
            <button className="dark grow" style={{ padding: 18, fontSize: 18 }} disabled={busy || !name.trim() || !goal.trim()} onClick={save}>시작하기</button>
          </div>
        </div>
      )}
    </div>
  );
}
