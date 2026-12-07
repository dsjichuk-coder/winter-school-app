'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { useMe, useTick } from '@/lib/useMe';
import Bar from '@/components/Bar';
import Character from '@/components/Character';
import QuestionModal from '@/components/QuestionModal';
import CheckoutModal from '@/components/CheckoutModal';
import PaceBar from '@/components/PaceBar';
import SlotBlocks from '@/components/SlotBlocks';
import { subj, SUBJECTS, MONTH_GOALS, DAILY_GOAL_HOURS, MAX_SESSION_MIN, fmtDur, fmtDate, hm, subjectColor, slotEndMs } from '@/lib/config';

// 보딩: 월간 캘린더 / 오늘 중 고르기
export default function Hub() {
  const router = useRouter();
  const { d, load, skew } = useMe();
  const tick = useTick();
  const [modal, setModal] = useState(null);
  if (!d) return <div className="s-wrap muted">불러오는 중…</div>;

  const now = tick + skew;
  const running = d.running;
  const capS = running ? (Math.min(slotEndMs(running.date, running.slot), new Date(running.started_at).getTime() + MAX_SESSION_MIN * 60e3) - new Date(running.started_at).getTime()) / 1000 : 0;
  const delta = running ? Math.max(0, Math.min((now - new Date(running.started_at)) / 1000, capS) - Math.min((new Date(d.serverNow) - new Date(running.started_at)) / 1000, capS)) : 0;
  const todayTotal = d.today.total + delta;
  const monthTotal = d.month.total + delta;
  const goal = (d.student.daily_goal_hours || DAILY_GOAL_HOURS) * 3600;
  const name = d.student.display_name || d.student.name;
  const unrated = d.slots.flatMap((s) => s.sessions).filter((s) => s.ended_at && s.completion == null).length;
  const hour = new Date(now + 9 * 3600e3).getUTCHours();
  const hello = hour < 12 ? '좋은 아침이에요' : hour < 18 ? '오후도 힘내요' : '오늘도 수고했어요';
  const runSlot = running ? d.slots.find((s) => s.no === running.slot) : null;
  const top = [...(d.curriculum || [])].sort((a, b) => (a.pct - (d.period?.expectedPct || 0)) - (b.pct - (d.period?.expectedPct || 0))).slice(0, 2); // 가장 뒤처진 것부터

  return (
    <div className="s-wrap">
      {d.demo && <div className="demo" style={{ borderRadius: 12, marginBottom: 12 }}>데모 모드 · 실제 데이터가 아닙니다</div>}
      <div className="card hub-hero" style={{ alignItems: 'flex-start' }}>
        <Character kind={d.student.character} size={108} />
        <div className="grow">
          <div className="muted">{fmtDate(d.date)} · 등원 {hm(d.attendance?.check_in)}</div>
          <h1 style={{ marginTop: 6 }}>{name}님, {hello}</h1>
          <div style={{ fontSize: 19, fontWeight: 700, marginTop: 10 }}>“{d.student.goal}”</div>
          <div className="row wrap" style={{ gap: '6px 18px', marginTop: 14 }}>
            {SUBJECTS.filter((s) => d.student.goals?.[s]).map((s) => (
              <div key={s} className="row" style={{ gap: 8, fontSize: 14 }}><span className="chip" style={{ background: subjectColor(s), padding: '2px 9px' }}>{subj(s)}</span><span style={{ color: 'var(--sub)' }}>{d.student.goals[s]}</span></div>
            ))}
          </div>
        </div>
        <button className="small ghost" style={{ background: '#fff' }} onClick={() => router.push('/s/setup?step=1')}>목표 고치기</button>
      </div>
      {d.note && (
        <div className="card row" style={{ marginTop: 14, gap: 14, padding: '16px 22px', borderLeft: '5px solid var(--navy)' }}>
          <b style={{ whiteSpace: 'nowrap' }}>💬 크쌤 한마디</b>
          <span className="grow" style={{ fontSize: 16 }}>{d.note.text}</span>
          <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{d.note.date === d.date ? '오늘' : fmtDate(d.note.date)}</span>
        </div>
      )}

      <div className="hub-cards">
        <button className="hub-card" onClick={() => router.push('/s/month')}>
          <div className="row between"><h2>월간 캘린더</h2><span className="muted">{d.date.slice(5, 7).replace(/^0/, '')}월</span></div>
          <div>
            <div className="muted">이번 달 순공</div>
            <div className="big">{fmtDur(monthTotal)}</div>
          </div>
          <div style={{ paddingBottom: 18 }}>
            <Bar label="보상 기준" value={monthTotal} max={Math.max(MONTH_GOALS[1] * 3600 * 1.08, monthTotal)} right={null}
              marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
          </div>
          <div>
            <div className="row between" style={{ fontSize: 14, marginBottom: 2 }}>
              <span className="muted">두 달 계획 진척</span>
              <b>{d.curriculumPct != null ? `${d.curriculumPct}%` : '계획을 적어 주세요'}{d.curriculumPct != null && d.period?.started ? <span className="muted" style={{ fontWeight: 400 }}> · 계획대로면 {d.period.expectedPct}%</span> : null}</b>
            </div>
            {top.map((it) => <PaceBar key={it.id} item={it} period={d.period} compact />)}
          </div>
          <span className="go" style={{ background: 'var(--navy)' }}>월간 캘린더 열기</span>
        </button>

        <button className="hub-card" onClick={() => router.push('/s/today')}>
          <div className="row between"><h2>오늘</h2>{running ? <span className="chip" style={{ background: subjectColor(runSlot?.plan?.subject) }}>{subj(runSlot?.plan?.subject) || '공부'} 중</span> : null}</div>
          <div>
            <div className="muted">오늘 순공</div>
            <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
              <div className="big">{fmtDur(todayTotal)}</div>
              <span className="muted" style={{ fontSize: 18 }}>/ 목표 {fmtDur(goal)}</span>
            </div>
            <div style={{ height: 12, background: '#eef0f3', borderRadius: 7, marginTop: 10, overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(100, (todayTotal / goal) * 100)}%`, height: '100%', background: todayTotal >= goal ? '#12a27b' : 'var(--blue)', borderRadius: 7 }} />
            </div>
            <div style={{ fontSize: 14, marginTop: 6, color: 'var(--sub)' }}>
              {todayTotal >= goal ? <b style={{ color: '#12a27b' }}>오늘 목표 달성!</b> : <>목표까지 <b style={{ color: 'var(--text)' }}>{fmtDur(goal - todayTotal)}</b> 남음 · {Math.floor((todayTotal / goal) * 100)}%</>}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>오늘 시간표</div>
            <SlotBlocks slots={d.slots} running={running} size={34} />
          </div>
          <div className="goal-line">
            {d.attendance?.day_goal ? <>오늘의 목표 <b>“{d.attendance.day_goal}”</b></> : '들어가면 먼저 오늘의 목표를 한 문장으로 적어요.'}
          </div>
          <span className="go" style={{ background: 'var(--blue)' }}>{d.attendance?.day_goal ? '오늘 계획 열기' : '오늘 시작하기'}</span>
        </button>
      </div>

      <div className="hub-foot">
        <button onClick={() => router.push('/s/setup?profile=1')}>프로필 수정</button>
        <button onClick={() => setModal('q')}>질문하기</button>
        <span className="grow" />
        <button onClick={async () => { await api('/api/lock', {}); router.replace('/'); }}>자리 비움</button>
        <button className="dark" onClick={() => setModal('out')}>하원하기</button>
      </div>

      {modal === 'q' && <QuestionModal questions={d.questions} onClose={() => setModal(null)} onSent={load} />}
      {modal === 'out' && <CheckoutModal todayTotal={todayTotal} dayGoal={d.attendance?.day_goal} unrated={unrated} onRate={() => router.push('/s/today')} onClose={() => setModal(null)} />}
    </div>
  );
}
