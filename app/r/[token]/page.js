'use client';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';
import Bar from '@/components/Bar';
import PaceBar from '@/components/PaceBar';
import MyLectures from '@/components/MyLectures';
import { ACADEMY_NAME, MONTH_GOALS, fmtDur, fmtDate, hm } from '@/lib/config';

export default function ParentReport() {
  const { token } = useParams();
  const sp = useSearchParams();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const date = sp.get('date');
  useEffect(() => {
    api(`/api/report/${token}${date ? `?date=${date}` : ''}`).then(setR).catch((e) => setErr(e.message));
  }, [token, date]);
  if (err) return <div className="report"><div className="card">{err}</div></div>;
  if (!r) return <div className="report muted">불러오는 중…</div>;
  const rows = r.slots.filter((s) => s.summary.count || s.plan?.subject);
  const prev = new Date(new Date(r.date + 'T00:00:00Z').getTime() - 86400000).toISOString().slice(0, 10);
  const next = new Date(new Date(r.date + 'T00:00:00Z').getTime() + 86400000).toISOString().slice(0, 10);
  return (
    <div className="report">
      <div className="card" style={{ background: 'var(--navy)', color: '#fff' }}>
        <div style={{ opacity: .75, fontSize: 14 }}>{ACADEMY_NAME} 일일 리포트</div>
        <h1 style={{ margin: '6px 0' }}>{r.student.name}</h1>
        <div className="row between">
          <a href={`?date=${prev}`} style={{ color: '#fff' }}>◀</a>
          <span>{fmtDate(r.date)} · 등원 {hm(r.attendance?.check_in) || '-'} · 하원 {hm(r.attendance?.check_out) || '-'}</span>
          <a href={`?date=${next}`} style={{ color: '#fff' }}>▶</a>
        </div>
      </div>
      <div className="kpi">
        <div className="card"><div className="muted">오늘 순공</div><div className="v" style={{ color: 'var(--blue)' }}>{fmtDur(r.today.total)}</div></div>
        <div className="card"><div className="muted">평균 완성도</div><div className="v">{r.today.avgCompletion ?? '-'}%</div></div>
        <div className="card"><div className="muted">16시 이후 자율</div><div className="v" style={{ color: 'var(--self)' }}>{fmtDur(r.today.self)}</div></div>
        <div className="card"><div className="muted">함께한 학생 평균</div><div className="v">{r.classAvg != null ? fmtDur(r.classAvg) : '-'}</div></div>
      </div>
      {r.attendance?.coach_note && (
        <div className="card" style={{ borderLeft: '5px solid var(--navy)' }}>
          <span className="muted">💬 크쌤 한마디</span>
          <div style={{ fontWeight: 600, marginTop: 4, fontSize: 17 }}>{r.attendance.coach_note}</div>
        </div>
      )}
      {(r.attendance?.day_goal || r.attendance?.reflection) && (
        <div className="card">
          {r.attendance?.day_goal && <div><span className="muted">오늘의 목표</span><div style={{ fontWeight: 600, marginTop: 4 }}>“{r.attendance.day_goal}”</div></div>}
          {r.attendance?.reflection && <div style={{ marginTop: 10 }}><span className="muted">오늘 느낀 점</span><div style={{ fontWeight: 600, marginTop: 4 }}>“{r.attendance.reflection}”</div></div>}
        </div>
      )}
      <div className="card">
        <h3 style={{ marginBottom: 10 }}>칸별 계획과 기록</h3>
        {!rows.length && <div className="muted">기록이 없습니다.</div>}
        {rows.map((s) => (
          <div key={s.no} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <div>
              <div style={{ fontWeight: 600, color: s.type === 'self' ? 'var(--self)' : undefined }}>{s.start} {s.plan?.subject || s.label}</div>
              <div className="muted" style={{ fontSize: 13 }}>{[s.plan?.material, s.plan?.range_text].filter(Boolean).join(' / ')}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>{s.summary.count ? fmtDur(s.summary.total) : '-'}</div>
              <div className="muted" style={{ fontSize: 13 }}>{s.summary.avgCompletion != null ? `완성도 ${s.summary.avgCompletion}%` : ''}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="card" style={{ paddingBottom: 34 }}>
        <Bar label={`이번 달 누적 (${r.month.days}일 출석)`} value={r.month.total} self={r.month.self} max={Math.max(110 * 3600, r.month.total)}
          right={<b>{fmtDur(r.month.total)}</b>} marks={MONTH_GOALS.map((h) => ({ at: h * 3600, label: `${h}시간` }))} />
      </div>
      {r.curriculum?.length > 0 && (
        <div className="card">
          <div className="row between"><h3>두 달 계획 진척</h3><b>{r.curriculumPct}%</b></div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{r.period?.started ? `오늘까지 계획대로면 ${r.period.expectedPct}% (검은 선)` : '윈터스쿨 시작 전'}</div>
          {r.curriculum.map((it) => <PaceBar key={it.id} item={it} period={r.period} />)}
        </div>
      )}
      <MyLectures items={r.student.lectures} title="인강 처방" parent />
      <div className="muted" style={{ fontSize: 12, textAlign: 'center' }}>순공은 타이머로 잰 공부 시간과 크쌤이 출석으로 인정한 특강·수업 시간입니다. 반 평균은 익명으로 계산됩니다.</div>
    </div>
  );
}
