'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import Bar from '@/components/Bar';
import Character from '@/components/Character';
import PaceBar from '@/components/PaceBar';
import MyLectures from '@/components/MyLectures';
import { subj, SUBJECTS, UNITS, MONTH_GOALS, fmtDur, todayStr, subjectColor, fmtDate } from '@/lib/config';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const shift = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const shortH = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}시간${Math.floor((sec % 3600) / 60) ? ` ${Math.floor((sec % 3600) / 60)}분` : ''}` : sec > 0 ? `${Math.round(sec / 60)}분` : '');

export default function Month() {
  const router = useRouter();
  const today = todayStr();
  const [ym, setYm] = useState(today.slice(0, 7));
  const [d, setD] = useState(null);
  const [sel, setSel] = useState(today);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    let inTab = true;
    try { inTab = sessionStorage.getItem('ws_in') === '1'; } catch {}
    if (!inTab) { await api('/api/lock', {}).catch(() => {}); router.replace('/'); return; }
    try { setD(await api(`/api/month?ym=${ym}`)); } catch (e) { if (e.status === 401) router.replace('/'); else setErr(e.message); }
  }, [ym, router]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="s-wrap muted">{err || '불러오는 중…'}</div>;

  const [y, m] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDate = Object.fromEntries(d.days.map((x) => [x.date, x]));
  const cells = [...Array(first).fill(null), ...Array.from({ length: last }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`)];
  const selDay = byDate[sel];
  const goalSec = (d.student.daily_goal_hours || 5) * 3600;
  const subjects = SUBJECTS.filter((s) => d.items.some((x) => x.subject === s));

  async function saveItem(f) {
    try { await api('/api/curriculum', f); setForm(null); load(); } catch (e) { setErr(e.message); }
  }
  return (
    <div className="s-wrap">
      <div className="s-head">
        <button className="back" onClick={() => router.push('/s')}>← 처음으로</button>
        <div className="who"><Character kind={d.student.character} size={44} /><b>{d.student.display_name || d.student.name}의 월간 캘린더</b></div>
        <span className="grow" />
        <button className="back" onClick={() => setYm(shift(ym, -1))}>◀</button>
        <b style={{ fontSize: 20, minWidth: 110, textAlign: 'center' }}>{y}년 {m}월</b>
        <button className="back" onClick={() => setYm(shift(ym, 1))}>▶</button>
      </div>
      {err && <div className="err" style={{ marginBottom: 10 }} onClick={() => setErr('')}>{err}</div>}

      <div className="month-main">
        <div className="card">
          <div className="row between"><h3 style={{ fontSize: 20 }}>지금까지 공부한 시간</h3>{d.cumulative?.first && <span className="muted" style={{ fontSize: 13 }}>{fmtDate(d.cumulative.first)}부터</span>}</div>
          <div className="big" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-1px', margin: '10px 0 2px', fontVariantNumeric: 'tabular-nums' }}>{fmtDur(d.cumulative?.total || 0)}</div>
          <div className="muted" style={{ fontSize: 15 }}>{d.cumulative?.days || 0}일 공부 · 하루 평균 {fmtDur(d.cumulative?.avg || 0)}</div>
          <div style={{ marginTop: 22, fontWeight: 700, marginBottom: 10 }}>과목별 누적</div>
          {!d.cumulative?.bySubject?.length ? <div className="muted">아직 기록이 없어요.</div> : (
            <div style={{ display: 'grid', gap: 12 }}>
              {d.cumulative.bySubject.map(([k, sec]) => (
                <div key={k}>
                  <div className="row between" style={{ alignItems: 'baseline' }}>
                    <span style={{ fontWeight: 700, color: subjectColor(k) }}>{subj(k)}</span>
                    <span><b style={{ fontSize: 20, fontVariantNumeric: 'tabular-nums' }}>{fmtDur(sec)}</b> <span className="muted" style={{ fontSize: 13 }}>{Math.round((sec / d.cumulative.total) * 100)}%</span></span>
                  </div>
                  <div style={{ height: 10, background: '#eef0f3', borderRadius: 6, marginTop: 4 }}>
                    <div style={{ width: `${Math.max(3, (sec / d.cumulative.bySubject[0][1]) * 100)}%`, height: '100%', background: subjectColor(k), borderRadius: 6 }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="muted" style={{ fontSize: 13, marginTop: 16 }}>특강·수업 출석 인정 시간도 포함돼요.</div>
        </div>

        <div>
          <div className="card">
            <div className="cal">
              {DOW.map((x) => <div key={x} className="dow">{x}</div>)}
              {cells.map((ds, i) => {
                if (!ds) return <div key={`b${i}`} className="blank" />;
                const x = byDate[ds];
                const tot = x?.total || 0;
                const lv = Math.min(1, tot / (goalSec * 1.2));
                const dark = lv > 0.55;
                return (
                  <button key={ds} className={`day ${x?.attended ? 'on' : ''} ${ds === today ? 'today' : ''} ${ds === sel ? 'sel' : ''}`} onClick={() => setSel(ds)}
                    style={tot > 0 ? { background: `rgba(56,102,242,${0.08 + lv * 0.72})`, color: dark ? '#fff' : undefined } : undefined}>
                    <span className="d" style={dark ? { color: 'rgba(255,255,255,.85)' } : undefined}>{Number(ds.slice(8))}{tot >= goalSec ? ' ✓' : ''}</span>
                    <span className="h">{shortH(tot)}</span>
                    {tot > 0 && (
                      <span className="mix">
                        {Object.entries(x.bySubject).sort((a, b) => b[1] - a[1]).map(([s, sec]) => <span key={s} style={{ width: `${(sec / tot) * 100}%`, background: subjectColor(s) }} />)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="row wrap" style={{ gap: 10, marginTop: 14, fontSize: 13 }}>
              <span className="muted">적게</span>{[0.15, 0.35, 0.55, 0.8].map((v) => <span key={v} style={{ width: 16, height: 16, borderRadius: 4, background: `rgba(56,102,242,${v})` }} />)}<span className="muted">많이 · ✓ 하루 목표 달성</span>
            </div>
            <div className="row wrap" style={{ gap: 14, marginTop: 8, fontSize: 13 }}>
              {SUBJECTS.map((s) => <span key={s} className="row" style={{ gap: 6 }}><span className="dot" style={{ background: subjectColor(s) }} />{subj(s)}</span>)}
            </div>
          </div>
          <div className="card" style={{ marginTop: 18, paddingBottom: 34 }}>
            <Bar label={`${m}월 순공 · ${d.month.days}일 출석`} value={d.month.total} self={d.month.self} max={Math.max(MONTH_GOALS[1] * 3600 * 1.08, d.month.total)}
              right={<b>{fmtDur(d.month.total)}</b>} marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="row between"><h3>{fmtDate(sel)}</h3><b className="num">{selDay?.total ? fmtDur(selDay.total) : ''}</b></div>
            {!selDay ? <div className="muted" style={{ marginTop: 8 }}>기록이 없는 날이에요.</div> : (
              <>
                {selDay.day_goal && <div className="goal-line" style={{ marginTop: 10 }}>목표 <b>“{selDay.day_goal}”</b></div>}
                {selDay.reflection && <div className="goal-line" style={{ marginTop: 6 }}>느낀 점 <b>“{selDay.reflection}”</b></div>}
                <div style={{ marginTop: 12 }}>
                  {Object.entries(selDay.bySubject).sort((a, b) => b[1] - a[1]).map(([s, sec]) => (
                    <div key={s} className="row" style={{ gap: 10, marginBottom: 6 }}>
                      <span className="dot" style={{ background: subjectColor(s) }} /><span style={{ width: 96 }}>{subj(s)}</span>
                      <div className="pbar grow"><span style={{ width: `${(sec / selDay.total) * 100}%`, background: subjectColor(s) }} /></div>
                      <span className="num" style={{ width: 80, textAlign: 'right' }}>{fmtDur(sec)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {d.student.lectures?.length > 0 && <div style={{ marginTop: 18 }}><MyLectures items={d.student.lectures} /></div>}
      <div style={{ marginTop: 18 }}>
        <div className="card plan-card">
          <div className="row between" style={{ marginBottom: 6 }}>
            <h3 style={{ fontSize: 20 }}>두 달 계획</h3>
            <div style={{ textAlign: 'right' }}>
              <b style={{ fontSize: 20 }}>{d.totalPct != null ? `전체 ${d.totalPct}%` : ''}</b>
              <div className="muted" style={{ fontSize: 13 }}>{d.period?.started ? `오늘까지 계획대로면 ${d.period.expectedPct}% (${d.period.passed}/${d.period.days}일)` : `${d.period?.start?.slice(5).replace('-', '/')}부터 시작`}</div>
            </div>
          </div>
          <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>과목별로 두 달 동안 끝낼 교재·강의를 적어 두세요. 매일 칸에 분량을 적고 완성도를 고르면 여기 진척도가 올라가요.</p>
          {!d.items.length && <div className="muted" style={{ padding: '14px 0' }}>아직 계획이 없어요. 아래에서 첫 교재를 추가해 보세요.</div>}
          <div className="plan-grid">
          {subjects.map((s) => (
            <div key={s} className="subj-block">
              <h4><span className="dot" style={{ background: subjectColor(s) }} />{subj(s)}</h4>
              {d.items.filter((x) => x.subject === s).map((it) => (
                <div key={it.id}>
                  <PaceBar item={it} period={d.period} />
                  <div className="row between" style={{ fontSize: 13, marginTop: -4, marginBottom: 6 }}>
                    <span className="muted">{m}월에 {it.doneMonth}{it.unit} 진행</span>
                    <button className="small ghost" onClick={() => setForm({ ...it })}>고치기</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
          </div>
          {form ? <ItemForm f={form} onSave={saveItem} onCancel={() => setForm(null)} onRemove={form.id ? () => saveItem({ id: form.id, remove: true }) : null} />
            : <button className="dark" style={{ width: '100%', marginTop: 6 }} onClick={() => setForm({ subject: '', title: '', total: '', unit: '강' })}>교재·강의 추가</button>}
        </div>

      </div>
    </div>
  );
}

function ItemForm({ f: init, onSave, onCancel, onRemove }) {
  const [f, setF] = useState(init);
  return (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14, marginTop: 6 }}>
      <div className="row wrap" style={{ gap: 8, marginBottom: 10 }}>
        {SUBJECTS.map((x) => (
          <button key={x} className="small" onClick={() => setF({ ...f, subject: x })}
            style={f.subject === x ? { background: subjectColor(x), color: '#fff' } : { background: '#fff', border: `1.5px solid ${subjectColor(x)}`, color: subjectColor(x) }}>{subj(x)}</button>
        ))}
      </div>
      <input placeholder="교재·강의 이름 (예: 쎈 수학1, 현우진 뉴런)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <div className="row" style={{ marginTop: 8 }}>
        <input className="grow" inputMode="decimal" placeholder="두 달 동안 끝낼 전체 분량" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value.replace(/[^\d.]/g, '') })} />
        <select style={{ width: 100 }} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        {onRemove && <button className="ghost" style={{ color: 'var(--red)' }} onClick={onRemove}>빼기</button>}
        <button className="ghost grow" onClick={onCancel}>취소</button>
        <button className="dark grow" disabled={!f.subject || !f.title || !f.total} onClick={() => onSave({ id: f.id, subject: f.subject, title: f.title, total: f.total, unit: f.unit })}>저장</button>
      </div>
    </div>
  );
}
