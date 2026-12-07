'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { shrinkImage } from '@/lib/image';
import Bar from '@/components/Bar';
import {
  SUBJECTS, COMPLETION_STEPS, MONTH_GOALS, MAX_SESSION_MIN, DAILY_GOAL_HOURS, fmtDur, fmtClock, hm, currentSlot, fmtDate,
} from '@/lib/config';

export default function StudentPage() {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [tick, setTick] = useState(Date.now());
  const [skew, setSkew] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [rate, setRate] = useState(null); // 완성도 선택 대기 세션
  const [modal, setModal] = useState(null); // 'out' | 'q'
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await api('/api/me');
      setD(r);
      setSkew(new Date(r.serverNow).getTime() - Date.now());
    } catch (e) {
      if (e.status === 401) router.replace('/');
      else setErr(e.message);
    }
  }, [router]);

  const [scrolled, setScrolled] = useState(false);
  const isRunning = !!d?.running;
  // 타이머가 도는 동안 태블릿 화면이 꺼지지 않게
  useEffect(() => {
    if (!isRunning || !('wakeLock' in navigator)) return;
    let lock = null, alive = true;
    const get = () => navigator.wakeLock.request('screen').then((l) => { if (alive) lock = l; else l.release(); }).catch(() => {});
    get();
    const onVis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', onVis); };
  }, [isRunning]);
  useEffect(() => {
    if (d && !scrolled) {
      document.querySelector('.slot.now')?.scrollIntoView({ block: 'center' });
      setScrolled(true);
    }
  }, [d, scrolled]);

  useEffect(() => {
    load();
    const a = setInterval(load, 30000);
    const b = setInterval(() => setTick(Date.now()), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [load]);

  if (!d) return <div style={{ padding: 40 }} className="muted">{err || '불러오는 중…'}</div>;

  const now = tick + skew;
  const running = d.running;
  const runSec = running ? Math.min((now - new Date(running.started_at).getTime()) / 1000, MAX_SESSION_MIN * 60) : 0;
  const serverRun = running ? Math.min((new Date(d.serverNow) - new Date(running.started_at)) / 1000, MAX_SESSION_MIN * 60) : 0;
  const delta = runSec - serverRun; // 마지막 조회 이후 흐른 시간
  const todayTotal = d.today.total + delta;
  const todaySelf = d.today.self + (running?.is_self ? delta : 0);
  const monthTotal = d.month.total + delta;
  const cur = currentSlot(new Date(now));
  const goal = (d.student.daily_goal_hours || DAILY_GOAL_HOURS) * 3600;
  const monthMax = MONTH_GOALS[MONTH_GOALS.length - 1] * 3600 * 1.1;
  const unrated = d.slots.flatMap((s) => s.sessions).filter((s) => s.ended_at && s.completion == null);

  async function savePlan(slot, override) {
    const p = override || drafts[slot];
    if (!p) return;
    await api('/api/plan', { slot, ...p }).catch((e) => setErr(e.message));
    setDrafts((x) => { const y = { ...x }; delete y[slot]; return y; });
    load();
  }
  function field(slot, plan, k) {
    return drafts[slot]?.[k] ?? plan?.[k] ?? '';
  }
  function setField(slot, plan, k, v) {
    setDrafts((x) => ({ ...x, [slot]: { subject: plan?.subject || '', material: plan?.material || '', range_text: plan?.range_text || '', ...x[slot], [k]: v } }));
  }
  async function start(slot) {
    setBusy(true);
    try { await api('/api/timer/start', { slot }); await load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function stop() {
    setBusy(true);
    try {
      const r = await api('/api/timer/stop', {});
      if (r.session) setRate(r.session);
      await load();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function rateIt(sessionId, completion) {
    await api('/api/timer/stop', { sessionId, completion }).catch((e) => setErr(e.message));
    setRate(null);
    load();
  }
  async function lock() {
    await api('/api/lock', {});
    router.replace('/');
  }

  const runningSlot = running ? d.slots.find((s) => s.no === running.slot) : null;
  const nowHM = new Date(now + 9 * 3600e3).toISOString().slice(11, 16);
  // 쉬는 시간이면 다음 칸, 마지막 칸 이후면 마지막 칸
  const targetSlot = runningSlot || cur || d.slots.find((s) => s.start > nowHM) || d.slots[d.slots.length - 1];

  return (
    <div>
      {d.demo && <div className="demo">데모 모드 · 실제 데이터가 아닙니다</div>}
      <div className="topbar">
        <div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{d.student.name}</div>
          <div style={{ fontSize: 13, opacity: .75 }}>{fmtDate(d.date)} · 등원 {hm(d.attendance?.check_in)}</div>
        </div>
        <Bar label="오늘 순공" value={todayTotal} self={todaySelf} max={Math.max(goal * 1.5, todayTotal)}
          right={<b>{fmtDur(todayTotal)}{todaySelf > 0 ? ` (자율 ${fmtDur(todaySelf)})` : ''}</b>}
          marks={[{ at: goal, label: `목표 ${goal / 3600}시간` }]} />
        <Bar label="이번 달 순공" value={monthTotal} max={Math.max(monthMax, monthTotal)}
          right={<b>{fmtDur(monthTotal)}</b>}
          marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
        <div className="row">
          <button className="ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }} onClick={() => setModal('q')}>질문하기</button>
        </div>
      </div>

      {err && <div className="err" style={{ padding: '8px 24px' }} onClick={() => setErr('')}>{err}</div>}

      <div className="student-main">
        <div>
          <div className="row between" style={{ marginBottom: 10 }}>
            <h3>오늘의 계획</h3>
            {d.attendance?.plan_checked_at
              ? <span className="badge in">크쌤 확인 완료 ✓</span>
              : <span className="badge warn">칸마다 과목·교재·범위를 적어 주세요</span>}
          </div>
          {d.slots.map((s, i) => (
            <div key={s.no}>
              {i > 0 && d.slots[i - 1].end === '10:50' && <div className="lunch">11:00–12:00 점심 (한솥도시락, 학원 안에서)</div>}
              {i > 0 && d.slots[i - 1].type !== 'self' && s.type === 'self' && <div className="lunch">16:00부터는 자율 연장 (원하는 학생만 · 순공은 '자율'로 표시)</div>}
              <div className={`slot ${cur?.no === s.no ? 'now' : ''} ${s.type === 'self' ? 'selfslot' : ''}`}>
                <div className="time">{s.start}<small>{s.label}</small></div>
                <div className="plan-inputs">
                  <select value={field(s.no, s.plan, 'subject')} onChange={(e) => {
                    const v = e.target.value;
                    setField(s.no, s.plan, 'subject', v);
                    savePlan(s.no, { subject: v, material: field(s.no, s.plan, 'material'), range_text: field(s.no, s.plan, 'range_text') });
                  }}>
                    <option value="">과목</option>
                    {SUBJECTS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                  <input placeholder="교재·인강" value={field(s.no, s.plan, 'material')} onChange={(e) => setField(s.no, s.plan, 'material', e.target.value)} onBlur={() => savePlan(s.no)} />
                  <input placeholder="범위 (예: 3강, p.40~58)" value={field(s.no, s.plan, 'range_text')} onChange={(e) => setField(s.no, s.plan, 'range_text', e.target.value)} onBlur={() => savePlan(s.no)} />
                </div>
                <div className="stat">
                  {running?.slot === s.no
                    ? <span className="badge run">진행 중</span>
                    : s.summary.count
                      ? <>
                          <div><b>{fmtDur(s.summary.total)}</b></div>
                          <div className="muted">{s.summary.avgCompletion != null ? `완성도 ${s.summary.avgCompletion}%` : '완성도 미입력'}</div>
                          {!running && <button className="small ghost" style={{ marginTop: 4 }} disabled={busy} onClick={() => start(s.no)}>이어하기</button>}
                        </>
                      : <button className="small" disabled={busy} onClick={() => start(s.no)}>시작</button>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="timer-card card">
          {running ? (
            <>
              <div className="muted">{runningSlot?.label} · {runningSlot?.plan?.subject || '과목 미입력'} {runningSlot?.plan?.material ? `· ${runningSlot.plan.material}` : ''}</div>
              <div className={`timer-big running ${running.is_self ? 'self' : ''}`}>{fmtClock(runSec)}</div>
              <div className="muted" style={{ marginBottom: 16 }}>{hm(running.started_at)} 시작{running.is_self ? ' · 자율' : ''}</div>
              {runSec >= MAX_SESSION_MIN * 60 && <div className="badge warn" style={{ marginBottom: 12 }}>{MAX_SESSION_MIN}분까지만 인정돼요. 끄고 완성도를 입력한 뒤 다음 칸을 시작하세요.</div>}
              <button className="danger" style={{ width: '100%', padding: 18, fontSize: 20 }} disabled={busy} onClick={stop}>공부 끝 · 완성도 입력</button>
            </>
          ) : (
            <>
              <div className="muted">{targetSlot ? `${targetSlot.start}–${targetSlot.end} ${targetSlot.label}` : ''}</div>
              <div className="timer-big">00:00</div>
              <div className="muted" style={{ marginBottom: 16 }}>계획을 적고 시작을 누르면 순공이 기록됩니다</div>
              <button className="primary" style={{ width: '100%', padding: 18, fontSize: 20 }} disabled={busy || !targetSlot} onClick={() => start(targetSlot.no)}>
                {targetSlot?.label} 시작
              </button>
            </>
          )}

          {unrated.length > 0 && !rate && (
            <div style={{ marginTop: 16 }}>
              <button className="ghost" style={{ width: '100%' }} onClick={() => setRate(unrated[0])}>완성도 미입력 {unrated.length}건 입력하기</button>
            </div>
          )}

          <div className="row" style={{ marginTop: 24 }}>
            <button className="ghost grow" onClick={lock}>자리 비움</button>
            <button className="grow" onClick={() => setModal('out')}>하원하기</button>
          </div>
          <div className="muted" style={{ fontSize: 13, marginTop: 14 }}>
            오늘 순공 {fmtDur(todayTotal)} · 평균 완성도 {d.today.avgCompletion ?? '-'}%
          </div>
        </div>
      </div>

      {rate && (
        <div className="overlay">
          <div className="modal" style={{ textAlign: 'center' }}>
            <h2>이번 칸, 계획의 몇 %를 했나요?</h2>
            <div className="muted" style={{ margin: '8px 0 18px' }}>
              {d.slots.find((s) => s.no === rate.slot)?.label} · 순공 {fmtDur(rate.seconds)}
            </div>
            <div className="comp">
              {COMPLETION_STEPS.map((c) => <button key={c} onClick={() => rateIt(rate.id, c)}>{c}%</button>)}
            </div>
            <div className="muted" style={{ marginTop: 14, fontSize: 13 }}>솔직하게! 크쌤은 숫자보다 꾸준함을 봅니다.</div>
          </div>
        </div>
      )}

      {modal === 'out' && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>하원할까요?</h2>
            <p className="muted">켜져 있는 타이머는 멈추고, 오늘 기록이 학부모님 리포트로 정리됩니다. 휴대폰 챙기는 것 잊지 마세요.</p>
            <p>오늘 순공 <b>{fmtDur(todayTotal)}</b></p>
            {unrated.length > 0 && <p className="err">완성도를 안 적은 칸이 {unrated.length}개 있어요. 먼저 입력해 주세요.</p>}
            <div className="row">
              <button className="ghost grow" onClick={() => setModal(null)}>취소</button>
              {unrated.length > 0
                ? <button className="primary grow" onClick={() => { setModal(null); setRate(unrated[0]); }}>완성도 입력하기</button>
                : <button className="primary grow" onClick={async () => { try { await api('/api/checkout', {}); router.replace('/'); } catch (e) { setErr(e.message); setModal(null); } }}>하원</button>}
            </div>
          </div>
        </div>
      )}

      {modal === 'q' && <QuestionModal questions={d.questions} onClose={() => setModal(null)} onSent={load} />}
    </div>
  );
}

function QuestionModal({ questions, onClose, onSent }) {
  const [subject, setSubject] = useState('영어');
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { setImage(await shrinkImage(f)); } catch (x) { setMsg(x.message); }
  }
  async function send() {
    setSending(true);
    try {
      await api('/api/question', { subject, text, image });
      setText(''); setImage(null);
      setMsg('질문이 등록됐어요. 크쌤이 확인 후 답해 줍니다.');
      onSent();
    } catch (e) { setMsg(e.message); }
    setSending(false);
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2>질문하기</h2><button className="small ghost" onClick={onClose}>닫기</button></div>
        <p className="muted" style={{ fontSize: 13 }}>수능 기출 AI 답변은 준비 중입니다. 지금은 크쌤이 직접 답해 줍니다.</p>
        <div className="row" style={{ marginBottom: 8 }}>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ width: 140 }}>
            {SUBJECTS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <textarea rows={3} placeholder="예: 이 문제 빈칸 정답이 왜 ③인가요? (사진만 보내도 돼요)" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row" style={{ marginTop: 8 }}>
          <label className="ghost" style={{ flex: 1, textAlign: 'center', padding: 12, border: '1px solid var(--line)', borderRadius: 12, cursor: 'pointer' }}>
            📷 문제 사진 찍기
            <input type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: 'none' }} />
          </label>
          <label className="ghost" style={{ flex: 1, textAlign: 'center', padding: 12, border: '1px solid var(--line)', borderRadius: 12, cursor: 'pointer' }}>
            🖼 앨범에서 고르기
            <input type="file" accept="image/*" onChange={pick} style={{ display: 'none' }} />
          </label>
        </div>
        {image && (
          <div style={{ position: 'relative', marginTop: 8 }}>
            <img src={image} alt="첨부 사진" style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 12, background: '#f4f6fb' }} />
            <button className="small" style={{ position: 'absolute', top: 6, right: 6 }} onClick={() => setImage(null)}>사진 빼기</button>
          </div>
        )}
        <button className="primary" style={{ width: '100%', marginTop: 8 }} disabled={sending} onClick={send}>{sending ? '보내는 중…' : '보내기'}</button>
        {msg && <div style={{ marginTop: 8 }}>{msg}</div>}
        <div style={{ marginTop: 18 }}>
          {questions.map((q) => (
            <div key={q.id} className="card" style={{ marginBottom: 8, background: '#f7f8fb' }}>
              <div className="muted" style={{ fontSize: 12 }}>{q.subject} · {hm(q.created_at)}</div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{q.question}</div>
              {q.has_image && <a href={`/api/qimg/${q.id}`} target="_blank" rel="noreferrer"><img src={`/api/qimg/${q.id}`} alt="질문 사진" style={{ maxWidth: '100%', maxHeight: 180, marginTop: 6, borderRadius: 8 }} /></a>}
              {q.answer
                ? <div style={{ marginTop: 8, whiteSpace: 'pre-wrap', color: 'var(--blue)' }}>{q.answered_by === 'ai' ? 'AI' : '크쌤'}: {q.answer}</div>
                : <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>답변 대기 중</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
