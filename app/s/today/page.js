'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { useMe, useTick } from '@/lib/useMe';
import Bar from '@/components/Bar';
import Character from '@/components/Character';
import QuestionModal from '@/components/QuestionModal';
import CheckoutModal from '@/components/CheckoutModal';
import {
  SUBJECTS, UNITS, COMPLETION_STEPS, MONTH_GOALS, MAX_SESSION_MIN, DAILY_GOAL_HOURS,
  fmtDur, fmtClock, hm, currentSlot, fmtDate, subjectColor,
} from '@/lib/config';

const tint = (hex) => `${hex}14`;

export default function Today() {
  const router = useRouter();
  const { d, load, skew, err, setErr } = useMe({ every: 30000 });
  const tick = useTick();
  const [rate, setRate] = useState(null);
  const [modal, setModal] = useState(null); // 'out' | 'q' | 'goal'
  const [edit, setEdit] = useState(null); // 편집 중인 칸
  const [busy, setBusy] = useState(false);

  const isRunning = !!d?.running;
  useEffect(() => {
    if (!isRunning || !('wakeLock' in navigator)) return;
    let lock = null, alive = true;
    const get = () => navigator.wakeLock.request('screen').then((l) => { if (alive) lock = l; else l.release(); }).catch(() => {});
    get();
    const onVis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', onVis); };
  }, [isRunning]);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (d && !scrolled) { document.querySelector('.slot.running, .slot.now')?.scrollIntoView({ block: 'center' }); setScrolled(true); }
  }, [d, scrolled]);

  if (!d) return <div className="s-wrap muted">{err || '불러오는 중…'}</div>;

  const now = tick + skew;
  const running = d.running;
  const cap = MAX_SESSION_MIN * 60;
  const runSec = running ? Math.min((now - new Date(running.started_at).getTime()) / 1000, cap) : 0;
  const delta = running ? Math.max(0, runSec - Math.min((new Date(d.serverNow) - new Date(running.started_at)) / 1000, cap)) : 0;
  const todayTotal = d.today.total + delta;
  const todaySelf = d.today.self + (running?.is_self ? delta : 0);
  const monthTotal = d.month.total + delta;
  const cur = currentSlot(new Date(now));
  const goal = (d.student.daily_goal_hours || DAILY_GOAL_HOURS) * 3600;
  const unrated = d.slots.flatMap((s) => s.sessions).filter((s) => s.ended_at && s.completion == null);
  const runningSlot = running ? d.slots.find((s) => s.no === running.slot) : null;
  const nowHM = new Date(now + 9 * 3600e3).toISOString().slice(11, 16);
  const target = runningSlot || cur || d.slots.find((s) => s.start > nowHM) || d.slots[d.slots.length - 1];
  const tColor = subjectColor(target?.plan?.subject);
  const needGoal = !d.attendance?.day_goal;

  async function start(slot) {
    setBusy(true);
    try { await api('/api/timer/start', { slot }); await load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function stop() {
    setBusy(true);
    try { const r = await api('/api/timer/stop', {}); if (r.session) setRate(r.session); await load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function rateIt(sessionId, completion) {
    await api('/api/timer/stop', { sessionId, completion }).catch((e) => setErr(e.message));
    setRate(null);
    load();
  }

  return (
    <div className="s-wrap">
      {d.demo && <div className="demo" style={{ borderRadius: 12, marginBottom: 12 }}>데모 모드 · 실제 데이터가 아닙니다</div>}
      <div className="s-head">
        <button className="back" onClick={() => router.push('/s')}>← 처음으로</button>
        <div className="who"><Character kind={d.student.character} size={44} /><div><b>{d.student.display_name || d.student.name}</b><div className="muted" style={{ fontSize: 13 }}>{fmtDate(d.date)} · 등원 {hm(d.attendance?.check_in)}</div></div></div>
        <button className="grow goal-line" style={{ background: '#fff', textAlign: 'left', fontWeight: 400 }} onClick={() => setModal('goal')}>
          오늘의 목표 <b>“{d.attendance?.day_goal || '아직 없음'}”</b>
        </button>
      </div>

      <div className="today-top">
        <div className="card" style={{ paddingBottom: 34 }}>
          <Bar label="오늘 순공" value={todayTotal} self={todaySelf} max={Math.max(goal * 1.4, todayTotal)}
            right={<b>{fmtDur(todayTotal)}{todaySelf > 0 ? ` · 자율 ${fmtDur(todaySelf)}` : ''}</b>}
            marks={[{ at: goal, label: `목표 ${goal / 3600}시간` }]} />
        </div>
        <div className="card" style={{ paddingBottom: 34 }}>
          <Bar label="이번 달 순공" value={monthTotal} max={Math.max(MONTH_GOALS[1] * 3600 * 1.08, monthTotal)}
            right={<b>{fmtDur(monthTotal)}</b>} marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
        </div>
      </div>

      {err && <div className="err" style={{ marginBottom: 10 }} onClick={() => setErr('')}>{err}</div>}

      <div className="today-main">
        <div className="card flow">
          <div className="row between" style={{ marginBottom: 6 }}>
            <h3>오늘의 시간표</h3>
            {d.attendance?.plan_checked_at ? <span className="badge in">크쌤 확인 완료</span> : <span className="muted" style={{ fontSize: 14 }}>칸을 눌러 과목·교재·범위를 적어요</span>}
          </div>
          {d.slots.map((s, i) => {
            const c = s.plan?.subject ? subjectColor(s.plan.subject) : null;
            const isRun = running?.slot === s.no;
            return (
              <div key={s.no}>
                {i > 0 && d.slots[i - 1].end === '10:50' && <div className="divider">11:00–12:00 점심</div>}
                {i > 0 && d.slots[i - 1].type !== 'self' && s.type === 'self' && <div className="divider">16:00부터 자율 연장</div>}
                <button className={`slot ${cur?.no === s.no ? 'now' : ''} ${isRun ? 'running' : ''}`} style={c ? { '--c': c, '--tint': tint(c) } : undefined} onClick={() => setEdit(s)}>
                  <div className="time">{s.start}<small>{s.label}</small></div>
                  <div className="stripe" />
                  <div className="what">
                    {s.plan?.subject ? (
                      <>
                        <b style={{ color: c }}>{s.plan.subject}</b> <b>{s.plan.material}</b>
                        <div className="sub">{[s.plan.range_text, s.plan.amount ? `${s.plan.amount}${d.curriculum.find((x) => x.id === s.plan.curriculum_id)?.unit || ''}` : ''].filter(Boolean).join(' · ') || '범위를 적어 주세요'}</div>
                      </>
                    ) : <span className="empty">계획 적기</span>}
                  </div>
                  <div className="stat">
                    {isRun ? <span className="chip" style={{ background: c || 'var(--blue)' }}>진행 중</span>
                      : s.summary.count ? <><b>{fmtDur(s.summary.total)}</b><div className="muted">{s.summary.avgCompletion != null ? `완성도 ${s.summary.avgCompletion}%` : '완성도 미입력'}</div></>
                        : <span className="muted">-</span>}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <div className={`timer-card ${running ? 'on' : 'card'}`} style={{ '--c': tColor }}>
          {running ? (
            <>
              <div className="muted" style={{ fontSize: 15 }}>{runningSlot?.start} {runningSlot?.label}</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 8 }}>{runningSlot?.plan?.subject || '과목 미입력'} {runningSlot?.plan?.material || ''}</div>
              <div className="timer-big">{fmtClock(runSec)}</div>
              <div className="muted" style={{ marginBottom: 18 }}>{hm(running.started_at)} 시작{running.is_self ? ' · 자율' : ''}</div>
              {runSec >= cap && <div className="badge warn" style={{ marginBottom: 12, whiteSpace: 'normal' }}>{MAX_SESSION_MIN}분까지만 인정돼요. 끄고 완성도를 입력하세요.</div>}
              <button className="main-btn" disabled={busy} onClick={stop}>공부 끝 · 완성도 입력</button>
            </>
          ) : (
            <>
              <div className="muted" style={{ fontSize: 15 }}>{target ? `${target.start}–${target.end} ${target.label}` : ''}</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 8, color: target?.plan?.subject ? tColor : 'var(--muted)' }}>
                {target?.plan?.subject ? `${target.plan.subject} ${target.plan.material || ''}` : '계획을 먼저 적어요'}
              </div>
              <div className="timer-big" style={{ color: '#c4cad3' }}>00:00</div>
              <div className="muted" style={{ marginBottom: 18 }}>시작을 누르면 순공이 기록됩니다</div>
              <button className="main-btn primary" style={{ background: target?.plan?.subject ? tColor : 'var(--blue)' }} disabled={busy || !target} onClick={() => start(target.no)}>
                {target?.summary.count ? '이어서 시작' : '공부 시작'}
              </button>
            </>
          )}
          {unrated.length > 0 && !rate && (
            <button className="sub-btn" style={{ width: '100%', marginTop: 10 }} onClick={() => setRate(unrated[0])}>완성도 미입력 {unrated.length}건 입력하기</button>
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button className="sub-btn grow" onClick={() => setModal('q')}>질문하기</button>
            <button className="sub-btn grow" onClick={async () => { await api('/api/lock', {}); router.replace('/'); }}>자리 비움</button>
            <button className="sub-btn grow" onClick={() => setModal('out')}>하원하기</button>
          </div>
          <div className="muted" style={{ fontSize: 13, marginTop: 14 }}>오늘 평균 완성도 {d.today.avgCompletion ?? '-'}%</div>
        </div>
      </div>

      {(needGoal || modal === 'goal') && <GoalModal initial={d.attendance?.day_goal || ''} name={d.student.display_name || d.student.name} character={d.student.character} canClose={!needGoal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {edit && <SlotEditor slot={edit} curriculum={d.curriculum} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} onStart={running ? null : async () => { setEdit(null); await start(edit.no); }} />}
      {rate && (
        <div className="overlay">
          <div className="modal" style={{ textAlign: 'center' }}>
            <h2>이번 칸, 계획의 몇 %를 했나요?</h2>
            <div className="muted" style={{ margin: '8px 0 18px' }}>{d.slots.find((s) => s.no === rate.slot)?.label} · 순공 {fmtDur(rate.seconds)}</div>
            <div className="comp">{COMPLETION_STEPS.map((c) => <button key={c} onClick={() => rateIt(rate.id, c)}>{c}%</button>)}</div>
            <div className="muted" style={{ marginTop: 14, fontSize: 13 }}>적은 분량에 이 비율만큼 두 달 계획 진척이 올라가요.</div>
          </div>
        </div>
      )}
      {modal === 'out' && <CheckoutModal todayTotal={todayTotal} dayGoal={d.attendance?.day_goal} unrated={unrated.length} onRate={() => { setModal(null); setRate(unrated[0]); }} onClose={() => setModal(null)} />}
      {modal === 'q' && <QuestionModal questions={d.questions} onClose={() => setModal(null)} onSent={load} />}
    </div>
  );
}

function GoalModal({ initial, name, character, canClose, onClose, onSaved }) {
  const [t, setT] = useState(initial);
  const [err, setErr] = useState('');
  async function save() {
    try { await api('/api/daygoal', { day_goal: t }); onSaved(); } catch (e) { setErr(e.message); }
  }
  return (
    <div className="overlay" onClick={canClose ? onClose : undefined}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ gap: 14, marginBottom: 16 }}>
          <Character kind={character} size={64} />
          <div><h2>{name}님, 오늘의 목표는?</h2><div className="muted" style={{ marginTop: 4 }}>한 문장이면 충분해요. 하원할 때 돌아봅니다.</div></div>
        </div>
        <textarea className="sentence" rows={2} maxLength={80} autoFocus placeholder="예: 수학 쎈 3단원 끝내고 영어 단어 2일차 외우기" value={t} onChange={(e) => setT(e.target.value)} />
        {err && <div className="err" style={{ marginTop: 8 }}>{err}</div>}
        <div className="row" style={{ marginTop: 14 }}>
          {canClose && <button className="ghost grow" onClick={onClose}>취소</button>}
          <button className="dark grow" style={{ padding: 16 }} disabled={!t.trim()} onClick={save}>{canClose ? '저장' : '오늘 시작'}</button>
        </div>
      </div>
    </div>
  );
}

function SlotEditor({ slot, curriculum, onClose, onSaved, onStart }) {
  const p = slot.plan || {};
  const [subject, setSubject] = useState(p.subject || '');
  const [cid, setCid] = useState(p.curriculum_id || '');
  const [material, setMaterial] = useState(p.curriculum_id ? '' : (p.material || ''));
  const [range, setRange] = useState(p.range_text || '');
  const [amount, setAmount] = useState(p.amount ?? '');
  const [err, setErr] = useState('');
  const items = curriculum.filter((x) => x.subject === subject);
  const item = items.find((x) => x.id === cid);
  async function save(andStart) {
    try {
      await api('/api/plan', { slot: slot.no, subject, material, range_text: range, curriculum_id: cid || null, amount: cid ? amount : null });
      if (andStart && onStart) await onStart(); else onSaved();
    } catch (e) { setErr(e.message); }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2>{slot.start}–{slot.end} {slot.label}</h2><button className="small ghost" onClick={onClose}>닫기</button></div>
        <div style={{ fontWeight: 700, margin: '18px 0 8px' }}>과목</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {SUBJECTS.map((x) => (
            <button key={x} onClick={() => { setSubject(x); setCid(''); }}
              style={subject === x ? { background: subjectColor(x), color: '#fff' } : { background: '#fff', border: `1.5px solid ${subjectColor(x)}`, color: subjectColor(x) }}>{x}</button>
          ))}
        </div>
        {subject && (
          <>
            <div style={{ fontWeight: 700, margin: '18px 0 8px' }}>교재·강의</div>
            <select value={cid} onChange={(e) => setCid(e.target.value)}>
              <option value="">직접 적기</option>
              {items.map((x) => <option key={x.id} value={x.id}>{x.title} (전체 {x.total}{x.unit} 중 {x.done}{x.unit})</option>)}
            </select>
            {!items.length && <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>월간 캘린더에서 {subject} 두 달 계획을 적어 두면 여기서 고르고 진척도에 반영돼요.</div>}
            {!cid && <input style={{ marginTop: 8 }} placeholder="교재·인강 이름" value={material} onChange={(e) => setMaterial(e.target.value)} />}
            <div className="row" style={{ marginTop: 8 }}>
              <input className="grow" placeholder="범위 (예: 3강, p.40~58)" value={range} onChange={(e) => setRange(e.target.value)} />
              {cid && <><input style={{ width: 110 }} inputMode="decimal" placeholder="분량" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /><span>{item?.unit}</span></>}
            </div>
          </>
        )}
        {err && <div className="err" style={{ marginTop: 10 }}>{err}</div>}
        <div className="row" style={{ marginTop: 22 }}>
          <button className="ghost grow" disabled={!subject} onClick={() => save(false)}>저장</button>
          {onStart && <button className="grow" style={{ background: subject ? subjectColor(subject) : 'var(--blue)', color: '#fff' }} disabled={!subject} onClick={() => save(true)}>저장하고 이 칸 시작</button>}
        </div>
      </div>
    </div>
  );
}
