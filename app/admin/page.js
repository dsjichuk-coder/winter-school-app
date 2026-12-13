'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import Bar from '@/components/Bar';
import ConsultTab from '@/components/ConsultTab';
import { MONTH_GOALS, DAILY_GOAL_HOURS, fmtDur, hm, fmtDate, currentSlot } from '@/lib/config';
import { checkinText, reportText, reportImage, shareToKakao } from '@/lib/share';

export default function Admin() {
  const [authed, setAuthed] = useState(null);
  const [tab, setTab] = useState('now');
  const [ov, setOv] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try { setOv(await api('/api/admin/overview')); setAuthed(true); }
    catch (e) { if (e.status === 401) setAuthed(false); else setErr(e.message); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  if (authed === false) return <Login onOk={load} />;
  if (!ov) return <div style={{ padding: 40 }} className="muted">{err || '불러오는 중…'}</div>;

  const unsent = ov.notices.filter((n) => !n.sent_at).length;
  return (
    <div>
      {ov.demo && <div className="demo">데모 모드 · 가짜 데이터입니다 (서버 재시작 시 초기화)</div>}
      <div className="admin">
        <div className="row between wrap">
          <div>
            <h1>크쌤 관리자</h1>
            <div className="muted">{fmtDate(ov.date)} · 함께한 학생 평균 순공 {ov.classAvg != null ? fmtDur(ov.classAvg) : '-'}</div>
          </div>
          <div className="row">
            <button className="ghost small" onClick={load}>새로고침</button>
            <button className="ghost small" onClick={async () => { await api('/api/admin/logout', {}); location.reload(); }}>로그아웃</button>
          </div>
        </div>
        <div className="tabs">
          {[['now', '오늘 현황'], ['kakao', `카톡 보내기${unsent ? ` (${unsent})` : ''}`], ['month', '월간·보상'], ['q', `질문${ov.pendingQ ? ` (${ov.pendingQ})` : ''}`], ['consult', '상담·인강'], ['students', '학생 관리']].map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {err && <div className="err" onClick={() => setErr('')}>{err}</div>}
        {tab === 'now' && <NowTab ov={ov} reload={load} setErr={setErr} />}
        {tab === 'kakao' && <KakaoTab ov={ov} reload={load} setErr={setErr} />}
        {tab === 'month' && <MonthTab />}
        {tab === 'q' && <QTab reload={load} />}
        {tab === 'consult' && <ConsultTab />}
        {tab === 'students' && <StudentsTab reload={load} period={ov?.period} />}
      </div>
    </div>
  );
}

function Login({ onOk }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="kiosk" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <form className="card" style={{ width: 360 }} onSubmit={async (e) => {
        e.preventDefault();
        try { await api('/api/admin/login', { password: pw }); onOk(); } catch (x) { setErr(x.message); }
      }}>
        <h2 style={{ marginBottom: 14 }}>관리자 로그인</h2>
        <input type="password" placeholder="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        {err && <div className="err" style={{ marginTop: 8 }}>{err}</div>}
        <button className="primary" style={{ width: '100%', marginTop: 12 }}>로그인</button>
      </form>
    </div>
  );
}

function NowTab({ ov, reload, setErr }) {
  const [detail, setDetail] = useState(null);
  const act = async (studentId, action) => { try { await api('/api/admin/day', { studentId, action }); reload(); } catch (e) { setErr(e.message); } };
  const cur = currentSlot();
  return (
    <>
      <div className="grid-cards">
        {ov.rows.map((r) => {
          const a = r.attendance;
          const status = !a ? ['none', '미등원'] : a.check_out ? ['out', `하원 ${hm(a.check_out)}`] : ['in', `등원 ${hm(a.check_in)}`];
          const runSlot = r.running ? r.slots.find((s) => s.no === r.running.slot) : null;
          return (
            <div key={r.student.id} className="card">
              <div className="row between">
                <div><b style={{ fontSize: 18 }}>{r.student.name}</b> <span className="muted" style={{ fontSize: 13 }}>{r.student.seat ? `${r.student.seat}번` : ''} {r.student.grade}</span></div>
                <span className={`badge ${status[0]}`}>{status[1]}</span>
              </div>
              <div style={{ margin: '10px 0' }}>
                {r.running
                  ? <span className="badge run">{runSlot?.label} 공부 중 · {hm(r.running.started_at)}~</span>
                  : a && !a.check_out ? <span className="badge warn">{cur ? `${cur.label} 시간인데 타이머 꺼짐` : '휴식'}</span> : null}
              </div>
              <Bar label="오늘" value={r.today.total} self={r.today.self} max={Math.max((r.student.daily_goal_hours || DAILY_GOAL_HOURS) * 3600 * 1.3, r.today.total)}
                right={<b>{fmtDur(r.today.total)}</b>} />
              <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>
                완성도 {r.today.avgCompletion ?? '-'}% · 계획 {r.planned}/{r.slots.length}칸 · 자율 {fmtDur(r.today.self)} · 이번 달 {fmtDur(r.month.total)}
              </div>
              <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
                <button className="small" onClick={() => setDetail(r)}>계획·기록 보기</button>
                {a && <button className={`small ${a.plan_checked_at ? '' : 'primary'}`} onClick={() => act(r.student.id, 'planCheck')}>{a.plan_checked_at ? '계획 확인 ✓' : '계획 확인'}</button>}
                {!a && <button className="small ghost" onClick={() => act(r.student.id, 'checkin')}>수동 등원</button>}
                {a && !a.check_out && <button className="small ghost" onClick={() => act(r.student.id, 'checkout')}>수동 하원</button>}
              </div>
            </div>
          );
        })}
      </div>
      {!ov.rows.length && <div className="card muted">학생 관리 탭에서 학생을 먼저 등록해 주세요.</div>}
      <div className="row" style={{ marginTop: 18 }}>
        <button className="ghost small" onClick={() => act(null, 'closeDay')}>오늘 마감 (남은 학생 모두 하원 처리)</button>
        <span className="muted" style={{ fontSize: 13 }}>매일 20:10에 자동 마감됩니다.</span>
      </div>
      {detail && <DayDetail r={detail} onClose={() => setDetail(null)} onSaved={() => { setDetail(null); reload(); }} setErr={setErr} />}
    </>
  );
}

function NoteBox({ r, onSaved, setErr }) {
  const [t, setT] = useState(r.attendance.coach_note || '');
  const [msg, setMsg] = useState('');
  return (
    <div className="row" style={{ marginTop: 10, gap: 8 }}>
      <input className="grow" maxLength={120} placeholder="크쌤 한 줄 (학생 화면·학부모 리포트에 보여요)" value={t} onChange={(e) => { setT(e.target.value); setMsg(''); }} />
      <button className="small primary" onClick={async () => { try { await api('/api/admin/day', { action: 'note', studentId: r.student.id, date: r.date, note: t }); setMsg('저장됨'); } catch (e) { setErr(e.message); } }}>저장</button>
      {msg && <span className="muted" style={{ fontSize: 13 }}>{msg}</span>}
    </div>
  );
}

// 특강·정규 수업 출석 인정: 그 시간을 1시간 단위 순공으로 기록 (학생은 고칠 수 없음)
function CreditBox({ r, onSaved, setErr }) {
  const [from, setFrom] = useState(16), [to, setTo] = useState(18), [busy, setBusy] = useState(false);
  async function credit(kind, f, t) {
    setBusy(true);
    try { await api('/api/admin/day', { action: 'credit', studentId: r.student.id, date: r.date, kind, from: f, to: t }); onSaved(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const hours = Array.from({ length: 13 }, (_, i) => 8 + i);
  return (
    <div style={{ marginTop: 12, padding: 12, border: '1px solid var(--line)', borderRadius: 12 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>특강·수업 출석 인정 <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>그 시간을 순공으로 넣습니다. 학생 타이머 기록은 대신 빠집니다.</span></div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="small" disabled={busy} onClick={() => credit('특강', 12, 16)}>🎤 특강 12~16시</button>
        <button className="small" disabled={busy} onClick={() => credit('수업', 16, 19)}>🧑‍🏫 수업 16~19시</button>
        <button className="small" disabled={busy} onClick={() => credit('수업', 17, 20)}>🧑‍🏫 수업 17~20시</button>
        <span className="muted" style={{ fontSize: 13 }}>직접:</span>
        <select style={{ width: 80 }} value={from} onChange={(e) => setFrom(+e.target.value)}>{hours.slice(0, -1).map((h) => <option key={h} value={h}>{h}시</option>)}</select>~
        <select style={{ width: 80 }} value={to} onChange={(e) => setTo(+e.target.value)}>{hours.slice(1).map((h) => <option key={h} value={h}>{h}시</option>)}</select>
        <button className="small ghost" disabled={busy} onClick={() => credit('수업', from, to)}>수업으로 인정</button>
      </div>
    </div>
  );
}

function DayDetail({ r, onClose, onSaved, setErr }) {
  const sessions = r.slots.flatMap((s) => s.sessions.map((x) => ({ ...x, label: `${s.start} ${s.label}` })));
  const [edits, setEdits] = useState({});
  async function save(x) {
    const e = edits[x.id] || {};
    try {
      await api('/api/admin/day', { action: 'editSession', sessionId: x.id, minutes: e.minutes ?? Math.round((x.seconds || 0) / 60), completion: e.completion ?? x.completion });
      onSaved();
    } catch (err) { setErr(err.message); }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2>{r.student.name} · {fmtDate(r.date)}</h2><button className="small ghost" onClick={onClose}>닫기</button></div>
        <div style={{ marginTop: 10, fontSize: 14, lineHeight: 1.7 }}>
          {r.student.goal && <div><span className="muted">다짐</span> “{r.student.goal}”</div>}
          {Object.entries(r.student.goals || {}).map(([k, v]) => <div key={k}><span className="muted">{k} 목표</span> {v}</div>)}
          <div><span className="muted">오늘의 목표</span> {r.attendance?.day_goal ? `“${r.attendance.day_goal}”` : '-'}</div>
          <div><span className="muted">오늘 느낀 점</span> {r.attendance?.reflection ? `“${r.attendance.reflection}”` : '-'}</div>
        </div>
        {r.attendance && <NoteBox r={r} onSaved={onSaved} setErr={setErr} />}
        <CreditBox r={r} onSaved={onSaved} setErr={setErr} />
        <div className="tscroll" style={{ marginTop: 12 }}><table>
          <thead><tr><th>시간</th><th>과목</th><th>교재·범위</th><th>순공</th><th>완성도</th></tr></thead>
          <tbody>
            {r.slots.map((s) => (
              <tr key={s.no}>
                <td style={{ color: s.type === 'self' ? 'var(--self)' : undefined }}>{s.start} {s.label}</td>
                <td>{s.plan?.subject || '-'}</td>
                <td>{[s.plan?.material, s.plan?.range_text].filter(Boolean).join(' / ') || '-'}</td>
                <td>{s.summary.count ? fmtDur(s.summary.total) : '-'}</td>
                <td>{s.summary.avgCompletion != null ? `${s.summary.avgCompletion}%` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {sessions.length > 0 && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer' }}>타이머 기록 보정 ({sessions.length}건)</summary>
            <div className="muted" style={{ fontSize: 13, margin: '6px 0' }}>끄는 걸 잊었거나 잘못 누른 기록을 고칩니다. 0분으로 저장하면 기록에서 빠집니다.</div>
            {sessions.map((x) => (
              <div key={x.id} className="row wrap" style={{ gap: 6, padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                <span style={{ width: 140 }}>{x.label}</span>
                <span className="muted" style={{ fontSize: 13, width: 90 }}>{hm(x.started_at)}~{x.ended_at ? hm(x.ended_at) : '진행 중'}</span>
                <input style={{ width: 80 }} inputMode="numeric" defaultValue={Math.round((x.ended_at ? x.seconds : 0) / 60)} onChange={(e) => setEdits({ ...edits, [x.id]: { ...edits[x.id], minutes: e.target.value } })} />분
                <select style={{ width: 100 }} defaultValue={x.completion ?? ''} onChange={(e) => setEdits({ ...edits, [x.id]: { ...edits[x.id], completion: e.target.value } })}>
                  <option value="">완성도 -</option>
                  {[0, 20, 40, 60, 80, 100].map((c) => <option key={c} value={c}>{c}%</option>)}
                </select>
                <button className="small" onClick={() => save(x)}>저장</button>
              </div>
            ))}
          </details>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <a href={`/r/${r.student.report_token}?date=${r.date}`} target="_blank" rel="noreferrer">학부모 리포트 화면 열기</a>
        </div>
      </div>
    </div>
  );
}

function KakaoTab({ ov, reload, setErr }) {
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');
  async function send(n, withImage) {
    setBusy(n.id); setMsg('');
    try {
      const { report } = await api(`/api/admin/notices?id=${n.id}`);
      const text = n.kind === 'checkin' ? checkinText(n, report) : reportText(report, location.origin);
      const blob = n.kind === 'report' && withImage ? await reportImage(report) : null;
      const how = await shareToKakao({ text, blob, filename: `${report.student.name}_${report.date}.png` });
      await api('/api/admin/notices', { id: n.id });
      if (how === 'copied') setMsg('이 기기는 공유창을 지원하지 않아 문구를 복사했습니다. 카카오톡에 붙여넣어 주세요.');
      if (how === 'shared-image') setMsg(`${report.student.name} 리포트를 보냈습니다. 카톡에 글이 빠졌다면 대화창에 길게 눌러 붙여넣기 하세요 (문구 복사돼 있음).`);
      reload();
    } catch (e) {
      if (e.name !== 'AbortError') setErr(e.message);
    }
    setBusy(null);
  }
  const groups = [['미발송', ov.notices.filter((n) => !n.sent_at)], ['보냄', ov.notices.filter((n) => n.sent_at)]];
  return (
    <div>
      <div className="card" style={{ marginBottom: 12, fontSize: 14 }}>
        대세님 휴대폰에서 이 화면을 열고 <b>보내기</b>를 누르면 공유창이 뜹니다. <b>카카오톡 → 학부모 대화방</b>을 고르면 발송됩니다.
        보내고 나면 자동으로 &lsquo;보냄&rsquo;으로 옮겨집니다. 등원 알림은 문구만, 일일 리포트는 이미지와 문구가 함께 갑니다.
      </div>
      {msg && <div className="card" style={{ marginBottom: 12 }}>{msg}</div>}
      {groups.map(([title, list]) => (
        <div key={title} style={{ marginBottom: 18 }}>
          <h3 style={{ marginBottom: 8 }}>{title} {list.length}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {list.map((n) => (
              <div key={n.id} className="card row between wrap" style={{ padding: 12, gap: 8 }}>
                <div>
                  <div><b>{n.student.name}</b> {n.kind === 'checkin' ? <span className="badge in">등원 알림</span> : <span className="badge run">일일 리포트</span>}</div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{fmtDate(n.date)} · {n.student.parent_name || '학부모'} {n.student.parent_phone}</div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {n.kind === 'report' && <button className="small ghost" disabled={busy === n.id} onClick={() => send(n, false)}>문구만</button>}
                  <button className={n.sent_at ? '' : 'primary'} style={{ padding: '10px 18px' }} disabled={busy === n.id} onClick={() => send(n, true)}>{n.sent_at ? '다시 보내기' : '보내기'}</button>
                </div>
              </div>
            ))}
            {!list.length && <div className="muted">없음</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthTab() {
  const [ym, setYm] = useState(new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7));
  const [d, setD] = useState(null);
  useEffect(() => { api(`/api/admin/month?ym=${ym}`).then(setD).catch(() => {}); }, [ym]);
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input type="month" value={ym} onChange={(e) => setYm(e.target.value)} style={{ width: 200 }} />
        <span className="muted">월 {MONTH_GOALS.join('시간 · ')}시간 달성 시 보상 (자율 시간 포함)</span>
      </div>
      <div className="tscroll"><table>
        <thead><tr><th>학생</th><th>출석일</th><th>월 순공</th><th>자율</th><th>평균 완성도</th><th style={{ width: '35%' }}>진행</th><th>보상</th></tr></thead>
        <tbody>
          {d?.rows.map((r) => (
            <tr key={r.student.id}>
              <td><b>{r.student.name}</b></td>
              <td>{r.days}일</td>
              <td>{fmtDur(r.total)}</td>
              <td>{fmtDur(r.self)}</td>
              <td>{r.avgCompletion ?? '-'}%</td>
              <td><Bar label="" value={r.total} self={r.self} max={Math.max(110 * 3600, r.total)} marks={[]} /></td>
              <td>{MONTH_GOALS.filter((g) => r.total >= g * 3600).map((g) => <span key={g} className="badge in" style={{ marginRight: 4 }}>{g}h</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}

function QTab({ reload }) {
  const [qs, setQs] = useState([]);
  const [ans, setAns] = useState({});
  const load = () => api('/api/admin/questions').then((r) => setQs(r.questions));
  useEffect(() => { load(); }, []);
  return (
    <div>
      <div className="card muted" style={{ marginBottom: 12, fontSize: 14 }}>학생 질문이 여기 쌓입니다. 2차에 수능 기출 AI가 먼저 답하도록 연결할 예정이고, 지금은 크쌤이 직접 답합니다.</div>
      {qs.map((q) => (
        <div key={q.id} className="card" style={{ marginBottom: 10 }}>
          <div className="muted" style={{ fontSize: 13 }}>{q.student_name} · {q.subject} · {fmtDate(q.created_at.slice(0, 10))} {hm(q.created_at)}</div>
          <div style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{q.question}</div>
          {q.has_image && <a href={`/api/qimg/${q.id}`} target="_blank" rel="noreferrer"><img src={`/api/qimg/${q.id}`} alt="질문 사진" style={{ maxWidth: '100%', maxHeight: 360, borderRadius: 10, margin: '4px 0 8px' }} /></a>}
          {q.answer ? <div style={{ color: 'var(--blue)', whiteSpace: 'pre-wrap' }}>{q.answered_by === 'ai' ? 'AI' : '크쌤'}: {q.answer}</div> : (
            <div className="row">
              <input placeholder="답변 입력" value={ans[q.id] || ''} onChange={(e) => setAns({ ...ans, [q.id]: e.target.value })} />
              <button className="primary small" style={{ whiteSpace: 'nowrap' }} onClick={async () => { await api('/api/admin/questions', { id: q.id, answer: ans[q.id] }); load(); reload(); }}>답변</button>
            </div>
          )}
        </div>
      ))}
      {!qs.length && <div className="muted">아직 질문이 없습니다.</div>}
    </div>
  );
}

const EMPTY = { name: '', grade: '', school: '', seat: '', pin: '', parent_name: '', parent_phone: '', daily_goal_hours: 7, memo: '', active: true };
function StudentsTab({ reload, period }) {
  const [pd, setPd] = useState(null);
  const [pmsg, setPmsg] = useState('');
  const [list, setList] = useState([]);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/api/admin/students').then((r) => setList(r.students));
  useEffect(() => { load(); }, []);
  async function save() {
    try { await api('/api/admin/students', edit); setEdit(null); load(); reload(); } catch (e) { setErr(e.message); }
  }
  const f = (k, label, props = {}) => (
    <label>{label}<input value={edit[k] ?? ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} {...props} /></label>
  );
  return (
    <div>
      <div className="card row wrap" style={{ marginBottom: 14, gap: 10 }}>
        <b>윈터스쿨 기간</b>
        <input type="date" style={{ width: 170 }} value={(pd || period || {}).start || ''} onChange={(e) => setPd({ ...(pd || period), start: e.target.value })} />
        <span>~</span>
        <input type="date" style={{ width: 170 }} value={(pd || period || {}).end || ''} onChange={(e) => setPd({ ...(pd || period), end: e.target.value })} />
        <button className="small" disabled={!pd} onClick={async () => { try { await api('/api/admin/day', { action: 'period', start: pd.start, end: pd.end }); setPmsg('저장됨'); reload(); } catch (e) { setPmsg(e.message); } }}>저장</button>
        <span className="muted" style={{ fontSize: 13 }}>{pmsg || '학생 두 달 계획의 페이스(오늘까지 계획대로면 몇 %) 계산에 씁니다.'}</span>
      </div>
      <button className="primary" onClick={() => { setErr(''); setEdit({ ...EMPTY }); }} style={{ marginBottom: 12 }}>학생 추가</button>
      <div className="tscroll"><table>
        <thead><tr><th>자리</th><th>이름</th><th>학년·학교</th><th>학부모</th><th>상태</th><th>리포트 링크</th><th></th></tr></thead>
        <tbody>
          {list.map((s) => (
            <tr key={s.id} style={{ opacity: s.active ? 1 : .5 }}>
              <td>{s.seat ?? '-'}</td>
              <td><b>{s.name}</b></td>
              <td>{s.grade} {s.school}</td>
              <td>{s.parent_name} {s.parent_phone}</td>
              <td>{s.active ? '재원' : '중단'}{s.pin_locked_until && new Date(s.pin_locked_until) > new Date() && <span className="badge warn" style={{ marginLeft: 4 }}>PIN 잠김 (수정→저장하면 풀림)</span>}</td>
              <td><a href={`/r/${s.report_token}`} target="_blank" rel="noreferrer">열기</a></td>
              <td><button className="small" onClick={() => { setErr(''); setEdit({ ...s, pin: '' }); }}>수정</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {edit && (
        <div className="overlay" onClick={() => setEdit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 12 }}>{edit.id ? '학생 수정' : '학생 추가'}</h2>
            <div className="form-grid">
              {f('name', '이름')}
              {f('seat', '자리 번호', { inputMode: 'numeric' })}
              {f('grade', '학년 (예: 예비고1)')}
              {f('school', '학교')}
              {f('pin', edit.id ? 'PIN 변경 (비우면 유지)' : 'PIN 4자리', { inputMode: 'numeric', maxLength: 4 })}
              {f('daily_goal_hours', '하루 목표 시간', { inputMode: 'numeric' })}
              {f('parent_name', '학부모 이름')}
              {f('parent_phone', '학부모 연락처')}
            </div>
            <label className="muted" style={{ display: 'block', marginTop: 10, fontSize: 13 }}>메모 (상담 내용, 인강 처방 등)
              <textarea rows={3} value={edit.memo || ''} onChange={(e) => setEdit({ ...edit, memo: e.target.value })} />
            </label>
            {edit.id && (
              <div className="row" style={{ marginTop: 10, fontSize: 14 }}>
                <label className="row" style={{ gap: 6 }}><input type="checkbox" style={{ width: 'auto' }} checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> 재원 중</label>
                <label className="row" style={{ gap: 6 }}><input type="checkbox" style={{ width: 'auto' }} checked={!!edit.resetToken} onChange={(e) => setEdit({ ...edit, resetToken: e.target.checked })} /> 리포트 링크 새로 발급</label>
              </div>
            )}
            {err && <div className="err" style={{ marginTop: 8 }}>{err}</div>}
            <div className="row" style={{ marginTop: 14 }}>
              <button className="ghost grow" onClick={() => setEdit(null)}>취소</button>
              <button className="primary grow" onClick={save}>저장</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
