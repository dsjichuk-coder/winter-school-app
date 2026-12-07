'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { useMe, useTick, useOnline } from '@/lib/useMe';
import { getPendingStop, setPendingStop, flushPendingStop } from '@/lib/pending';
import SubjectTimes, { subjectTotals } from '@/components/SubjectTimes';
import Bar from '@/components/Bar';
import Character from '@/components/Character';
import QuestionModal from '@/components/QuestionModal';
import CheckoutModal from '@/components/CheckoutModal';
import ClockTimer from '@/components/ClockTimer';
import SlotBlocks from '@/components/SlotBlocks';
import {
  SUBJECTS, UNITS, COMPLETION_STEPS, MONTH_GOALS, MAX_SESSION_MIN, DAILY_GOAL_HOURS,
  fmtDur, fmtClock, hm, currentSlot, fmtDate, subjectColor, subj,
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
  const online = useOnline();
  const [pend, setPend] = useState(null); // 인터넷이 끊긴 채 누른 '공부 끝' (저장 대기)
  useEffect(() => { setPend(getPendingStop()); }, []);
  const [wantRate, setWantRate] = useState(false); // 저장 대기였던 칸이 저장되면 완성도 묻기
  useEffect(() => {
    if (!wantRate || !d || d.running) return;
    const u = d.slots.flatMap((s) => s.sessions).filter((s) => s.ended_at && s.completion == null);
    if (u.length) setRate(u.sort((a, b) => a.ended_at.localeCompare(b.ended_at))[u.length - 1]);
    setWantRate(false);
  }, [wantRate, d]);
  useEffect(() => {
    if (!pend) return;
    const t = setInterval(async () => {
      await flushPendingStop();
      if (!getPendingStop()) { setPend(null); setWantRate(true); load(); }
    }, 5000);
    return () => clearInterval(t);
  }, [pend, load]);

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
  const runEnd = pend && running ? Math.min(pend.at, now) : now;
  const runSec = running ? Math.max(0, Math.min((runEnd - new Date(running.started_at).getTime()) / 1000, cap)) : 0;
  const delta = running ? Math.max(0, runSec - Math.min((new Date(d.serverNow) - new Date(running.started_at)) / 1000, cap)) : 0;
  const todayTotal = d.today.total + delta;
  const todaySelf = d.today.self + (running?.is_self ? delta : 0);
  const monthTotal = d.month.total + delta;
  const cur = currentSlot(new Date(now));
  const goal = (d.student.daily_goal_hours || DAILY_GOAL_HOURS) * 3600;
  const unrated = d.slots.flatMap((s) => s.sessions).filter((s) => s.ended_at && s.completion == null);
  const runningSlot = running ? d.slots.find((s) => s.no === running.slot) : null;
  const nowHM = new Date(now + 9 * 3600e3).toISOString().slice(11, 16);
  const curSlot = cur ? d.slots.find((s) => s.no === cur.no) : null;
  const target = runningSlot || curSlot || d.slots.find((s) => s.start > nowHM) || d.slots[d.slots.length - 1];
  const tColor = subjectColor(target?.plan?.subject);
  const needGoal = !d.attendance?.day_goal;
  const bySubject = subjectTotals(d.slots, running, delta);
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const nowMin = toMin(nowHM) + (Math.floor(now / 1000) % 60) / 60;
  // 다음 칸: 공부 중이면 지금 칸 다음, 아니면 지금 이후 처음 시작하는 칸
  const nextSlot = running ? d.slots.find((s) => s.no > running.slot) : d.slots.find((s) => s.start > nowHM);
  // 쉬는 시간(칸 사이, 점심 포함): 다음 칸 시작까지 남은 시간
  const prevOfNext = nextSlot ? d.slots[d.slots.indexOf(nextSlot) - 1] : null;
  const resting = !running && !cur && nextSlot && prevOfNext && nowHM >= prevOfNext.end;
  const restFull = resting ? (toMin(nextSlot.start) - toMin(prevOfNext.end)) * 60 : 0;
  const restSec = resting ? Math.max(0, (toMin(nextSlot.start) - nowMin) * 60) : 0;
  const isLunch = resting && prevOfNext.end === '10:50';
  const slotLeft = !running && cur ? Math.max(0, Math.ceil(toMin(cur.end) - nowMin)) : 0;
  const planText = (s) => s?.plan?.subject ? `${subj(s.plan.subject)} ${s.plan.material || ''}${s.plan.range_text ? ` · ${s.plan.range_text}` : ''}` : '계획 아직 없음';
  const tSubj = target?.plan?.subject;

  async function start(slot) {
    setBusy(true);
    try { await api('/api/timer/start', { slot }); await load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function stop() {
    setBusy(true);
    const at = Date.now() + skew;
    try { const r = await api('/api/timer/stop', { at }); if (r.session) setRate(r.session); await load(); }
    catch (e) {
      if (e.status) setErr(e.message);
      else { setPendingStop({ at }); setPend({ at }); setErr(''); } // 인터넷 끊김: 누른 시각으로 나중에 저장
    }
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
          <div style={{ marginTop: 30 }}><SlotBlocks slots={d.slots} running={running} size={30} /></div>
        </div>
        <div className="card" style={{ paddingBottom: 34 }}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>오늘 과목별</div>
          <SubjectTimes items={bySubject} />
          <div style={{ height: 22 }} />
          <Bar label="이번 달 순공" value={monthTotal} max={Math.max(MONTH_GOALS[1] * 3600 * 1.08, monthTotal)}
            right={<b>{fmtDur(monthTotal)}</b>} marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
        </div>
      </div>

      {(!online || pend) && (
        <div className="badge warn" style={{ display: 'block', whiteSpace: 'normal', padding: '12px 16px', fontSize: 15, marginBottom: 12, borderRadius: 12 }}>
          {pend ? `${hm(new Date(pend.at).toISOString())}에 누른 '공부 끝'을 저장하는 중이에요. 인터넷이 연결되면 그 시각으로 자동 저장돼요.`
            : '인터넷이 끊겼어요. 타이머 시간은 서버에 시작 시각으로 남아 있어 그대로 이어집니다.'}
        </div>
      )}
      {err && online && <div className="err" style={{ marginBottom: 10 }} onClick={() => setErr('')}>{err}</div>}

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
                        <b style={{ color: c }}>{subj(s.plan.subject)}</b> <b>{s.plan.material}</b>
                        <div className="sub">{[s.plan.range_text, s.plan.amount ? `${s.plan.amount}${d.curriculum.find((x) => x.id === s.plan.curriculum_id)?.unit || ''}` : ''].filter(Boolean).join(' · ') || '범위를 적어 주세요'}</div>
                      </>
                    ) : <span className="empty">계획 적기</span>}
                  </div>
                  <div className="stat">
                    {isRun ? <span className="chip" style={{ background: c || 'var(--blue)' }}>⏱ 진행 중</span>
                      : s.summary.count ? <><b>{fmtDur(s.summary.total)}</b><div className="muted">{s.summary.avgCompletion != null ? `완성도 ${s.summary.avgCompletion}%` : '완성도 미입력'}</div></>
                        : <span className="muted">-</span>}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <div className="timer-col">
        <div className="card timer-card" style={{ '--c': tColor }}>
          <div className="muted" style={{ fontSize: 15 }}>{(runningSlot || target) ? `${(runningSlot || target).start}–${(runningSlot || target).end} ${(runningSlot || target).label}` : ''}{running?.is_self ? ' · 자율' : ''}</div>
          <div style={{ fontSize: 26, fontWeight: 800, margin: '6px 0 14px', color: (runningSlot || target)?.plan?.subject ? tColor : 'var(--muted)' }}>
            {(runningSlot || target)?.plan?.subject ? `${subj((runningSlot || target).plan.subject)} ${(runningSlot || target).plan.material || ''}` : '왼쪽에서 이 칸 계획을 먼저 적어요'}
          </div>
          {resting
            ? <ClockTimer rest sec={restSec} full={restFull} caption={`${isLunch ? '점심' : '쉬는'} 시간 남음`} />
            : <ClockTimer sec={runSec} color={tColor} running={!!running} />}
          {running && !pend && runSec >= 50 * 60 && runSec < cap && <div className="badge warn" style={{ marginTop: 10, whiteSpace: 'normal' }}>50분 지났어요. 끝을 누르고 10분 쉬어요.</div>}
          {running && !pend && runSec >= cap && <div className="badge warn" style={{ marginTop: 10, whiteSpace: 'normal' }}>{MAX_SESSION_MIN}분까지만 인정돼요. 끄고 완성도를 입력하세요.</div>}
          <div style={{ marginTop: 18 }}>
            {pend ? <button className="main-btn dark" disabled>저장 대기 중…</button>
              : running
              ? <button className="main-btn dark" disabled={busy} onClick={stop}>■ 공부 끝 · 완성도 입력</button>
              : !target ? null
              : tSubj
                ? <button className="main-btn primary" style={{ background: tColor }} disabled={busy} onClick={() => start(target.no)}>▶ {subj(tSubj)} {target.summary.count ? '이어서' : '시작'}</button>
                : <button className="main-btn primary" style={{ background: 'var(--blue)' }} disabled={busy} onClick={() => setEdit(target)}>✎ 과목 고르고 시작</button>}
          </div>
          {pend && <div className="note-box" style={{ textAlign: 'left' }}>{hm(new Date(pend.at).toISOString())}에 끝낸 것으로 저장돼요. 인터넷이 연결되면 자동으로 저장되니 그대로 두세요.</div>}
          {running && !pend && <div className="muted" style={{ marginTop: 10, fontSize: 14 }}>{hm(running.started_at)}에 시작 · 다른 칸으로 넘어가려면 먼저 끝을 눌러요</div>}
          {!running && cur && slotLeft > 0 && <div className="muted" style={{ marginTop: 10, fontSize: 14 }}>이 칸 끝까지 {slotLeft}분</div>}
          {nextSlot && (
            <div className="next-line" style={{ '--nc': subjectColor(nextSlot.plan?.subject) }}>
              <span className="muted">다음 {nextSlot.start}</span> <b>{planText(nextSlot)}</b>
            </div>
          )}
          {unrated.length > 0 && !rate && (
            <button className="ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => setRate(unrated[0])}>완성도 미입력 {unrated.length}건 입력하기</button>
          )}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="back grow" onClick={() => setModal('q')}>질문하기</button>
          <button className="back grow" onClick={async () => { await api('/api/lock', {}); router.replace('/'); }}>자리 비움</button>
          <button className="dark grow" onClick={() => setModal('out')}>하원하기</button>
        </div>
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
        {slot.summary?.count > 0 && <div className="note-box">이미 공부한 {fmtDur(slot.summary.total)}은 그대로 두고 과목·교재·범위만 바뀌어요. 과목을 잘못 골랐다면 여기서 고치면 기록도 고쳐집니다. 시간은 크쌤만 고칠 수 있어요.</div>}
        <div style={{ fontWeight: 700, margin: '18px 0 8px' }}>과목</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {SUBJECTS.map((x) => (
            <button key={x} onClick={() => { setSubject(x); setCid(''); }}
              style={subject === x ? { background: subjectColor(x), color: '#fff' } : { background: '#fff', border: `1.5px solid ${subjectColor(x)}`, color: subjectColor(x) }}>{subj(x)}</button>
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
