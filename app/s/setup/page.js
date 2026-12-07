'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { useMe } from '@/lib/useMe';
import Character from '@/components/Character';
import { CHARACTERS, SUBJECTS, subjectColor, subj } from '@/lib/config';

// 첫 입장(언제든 수정): 캐릭터 → 이름·과목별 목표 → 마지막 다짐
export default function Setup() {
  const router = useRouter();
  const { d } = useMe({ needProfile: false, every: 600000 });
  const [step, setStep] = useState(null);
  const [profile, setProfile] = useState(false); // 프로필 수정에서만 캐릭터 단계 보임
  const [character, setCharacter] = useState('');
  const [name, setName] = useState('');
  const [goals, setGoals] = useState({});
  const [pledge, setPledge] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!d || step !== null) return;
    const st = d.student;
    setCharacter(st.character || '');
    setName(st.display_name || st.name || '');
    setGoals(st.goals || {});
    setPledge(Object.keys(st.goals || {}).length ? st.goal || '' : '');
    const q = new URLSearchParams(window.location.search);
    const want = Number(q.get('step'));
    setProfile(q.get('profile') === '1' || !st.character);
    setStep(!st.character ? 0 : [1, 2].includes(want) ? want : q.get('profile') === '1' ? 0 : 1);
  }, [d, step]);
  if (!d || step === null) return <div className="s-wrap muted">불러오는 중…</div>;

  const editing = !!d.student.character && Object.keys(d.student.goals || {}).length > 0;
  const hasGoal = SUBJECTS.some((s) => (goals[s] || '').trim());
  async function save() {
    setBusy(true); setErr('');
    try { await api('/api/profile', { character, display_name: name, goals, pledge }); router.replace('/s'); } catch (e) { setErr(e.message); setBusy(false); }
  }
  const SaveNow = editing ? <button className="ghost" disabled={busy || !character || !name.trim() || !hasGoal || !pledge.trim()} onClick={save}>저장하고 닫기</button> : null;

  return (
    <div className="s-wrap" style={{ maxWidth: 860 }}>
      <div className="row between" style={{ marginBottom: 18 }}>
        <div className="row" style={{ gap: 8 }}>
          {['캐릭터', '과목별 목표', '마지막 다짐'].map((t, i) => (i === 0 && !profile) ? null : (
            <button key={t} className="small" style={step === i ? { background: 'var(--navy)', color: '#fff' } : { background: '#fff' }} disabled={!editing && i > step} onClick={() => setStep(i)}>{profile ? `${i + 1}. ` : ''}{t}</button>
          ))}
        </div>
        {editing && <button className="back" onClick={() => router.replace('/s')}>닫기</button>}
      </div>

      {step === 0 && (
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
          <div className="row" style={{ marginTop: 22 }}>{SaveNow}<button className="dark grow" style={{ padding: 18, fontSize: 18 }} disabled={!character} onClick={() => setStep(1)}>다음</button></div>
        </div>
      )}

      {step === 1 && (
        <div className="card" style={{ padding: 28 }}>
          <div className="row" style={{ gap: 18, marginBottom: 20 }}>
            <Character kind={character} size={76} />
            <div>
              <h1 style={{ fontSize: 28 }}>이름과 과목별 목표를 적어 주세요</h1>
              <p className="muted" style={{ marginTop: 6 }}>공부할 과목만 적고 나머지는 비워 두세요. 나중에 언제든 고칠 수 있어요.</p>
            </div>
          </div>
          <label style={{ fontWeight: 700 }}>내 이름</label>
          <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} style={{ margin: '8px 0 20px', fontSize: 18 }} />
          {SUBJECTS.map((s) => (
            <div key={s} className="row" style={{ marginBottom: 10 }}>
              <span className="chip" style={{ background: subjectColor(s), width: 116, justifyContent: 'center' }}>{subj(s)}</span>
              <input className="grow" maxLength={80} placeholder={PH[s]} value={goals[s] || ''} onChange={(e) => setGoals({ ...goals, [s]: e.target.value })} />
            </div>
          ))}
          <div className="row" style={{ marginTop: 18 }}>
            {profile && <button className="ghost" onClick={() => setStep(0)}>이전</button>}{SaveNow}
            <button className="dark grow" style={{ padding: 18, fontSize: 18 }} disabled={!name.trim() || !hasGoal} onClick={() => setStep(2)}>다음</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card" style={{ padding: 28 }}>
          <div className="row" style={{ gap: 18, marginBottom: 20 }}>
            <Character kind={character} size={76} />
            <div>
              <h1 style={{ fontSize: 28 }}>마지막으로, 나에게 하는 다짐 한 문장</h1>
              <p className="muted" style={{ marginTop: 6 }}>매일 첫 화면에 크게 보여요.</p>
            </div>
          </div>
          <div className="card" style={{ background: '#f7f8fa', marginBottom: 16 }}>
            {SUBJECTS.filter((s) => (goals[s] || '').trim()).map((s) => (
              <div key={s} className="row" style={{ gap: 10, marginBottom: 6, fontSize: 15 }}><span className="dot" style={{ background: subjectColor(s) }} /><b style={{ width: 110 }}>{subj(s)}</b><span>{goals[s]}</span></div>
            ))}
          </div>
          <textarea className="sentence" rows={2} maxLength={80} placeholder="예: 두 달 동안 하루도 빠지지 않고 끝까지 간다" value={pledge} onChange={(e) => setPledge(e.target.value)} />
          {err && <div className="err" style={{ marginTop: 10 }}>{err}</div>}
          <div className="row" style={{ marginTop: 20 }}>
            <button className="ghost" onClick={() => setStep(1)}>이전</button>
            <button className="dark grow" style={{ padding: 18, fontSize: 18 }} disabled={busy || !pledge.trim()} onClick={save}>{editing ? '저장' : '시작하기'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

const PH = {
  국어: '예: 문학 기출 3회독, 모의고사 2등급', 수학: '예: 수1·수2 개념 2회독, 쎈 B단계까지',
  영어: '예: 수능특강 끝내고 모의고사 1등급 유지', 탐구: '예: 생명과학1 개념 1회독',
  한국사: '예: 개념 1회독', 제2외국어: '비워 둬도 돼요', 기타: '비워 둬도 돼요',
};
