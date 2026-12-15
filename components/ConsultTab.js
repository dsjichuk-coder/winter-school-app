'use client';
// 관리자 '상담' 탭: 초기 상담지 + 과목별 인강 고르기
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import { fmtDate, todayStr } from '@/lib/config';
import { TEACHERS, SITES, LEC_GROUPS, LEVELS, LEVEL_HINT, INTAKE_SUBJECTS, levelOf, scoreTeacher, teacher } from '@/lib/lectures';
import TeacherDetail, { TeacherPhoto, SiteBadge, CheckBadge, LectureSelect } from './TeacherDetail';

const ORDER = Object.fromEntries(TEACHERS.map((t, i) => [t.id, i])); // 같은 점수면 조사 자료 순서(사이트별 대표 강사 먼저)
const GRADES = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const EMPTY_INTAKE = { date: '', grade: '', track: '', target: '', mock: {}, naesin: {}, weak: '', habits: '', hours: '', lectureExp: '', wish: '', memo: '' };

// 과목 묶음별 학생 수준: 모의고사 등급(탐구는 통합사회·통합과학 중 좋은 쪽)
function groupLevel(intake, group) {
  const keys = INTAKE_SUBJECTS.filter((x) => x.group === group).map((x) => x.key);
  const gs = keys.map((k) => Number(intake?.mock?.[k])).filter(Boolean);
  return gs.length ? levelOf(Math.min(...gs)) : null;
}

export default function ConsultTab() {
  const [students, setStudents] = useState([]);
  const [sid, setSid] = useState('');
  const [view, setView] = useState('intake');
  const [c, setC] = useState(null);
  const [intake, setIntake] = useState(EMPTY_INTAKE);
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/api/admin/students').then((r) => setStudents(r.students.filter((s) => s.active))); }, []);
  useEffect(() => {
    if (!sid) { setC(null); return; }
    setMsg('');
    api(`/api/admin/consult?id=${sid}`).then((r) => { setC(r.consult); setIntake({ ...EMPTY_INTAKE, date: todayStr(), ...(r.consult.intake || {}) }); }).catch((e) => setMsg(e.message));
  }, [sid]);
  const st = students.find((s) => s.id === sid);

  async function save(patch, note = '저장했어요') {
    try { const r = await api('/api/admin/consult', { id: sid, ...patch }); setC(r.consult); setMsg(note); }
    catch (e) { setMsg(e.message); }
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row wrap" style={{ gap: 6 }}>
          <b style={{ marginRight: 6 }}>학생</b>
          {students.map((s) => (
            <button key={s.id} className={`small ${sid === s.id ? 'primary' : 'ghost'}`} onClick={() => setSid(s.id)}>
              {s.name}{s.lectures?.length ? ` · 인강 ${s.lectures.length}` : ''}
            </button>
          ))}
          <button className={`small ${!sid ? 'primary' : 'ghost'}`} onClick={() => { setSid(''); setView('pick'); }}>학생 없이 인강 둘러보기</button>
        </div>
      </div>
      {sid && (
        <div className="tabs" style={{ marginTop: 0 }}>
          <button className={view === 'intake' ? 'on' : ''} onClick={() => setView('intake')}>① 초기 상담지</button>
          <button className={view === 'pick' ? 'on' : ''} onClick={() => setView('pick')}>② 인강 고르기{c?.picks?.length ? ` (${c.picks.length})` : ''}</button>
          <button className={view === 'sum' ? 'on' : ''} onClick={() => setView('sum')}>③ 상담 요약</button>
          {msg && <span className="muted" style={{ alignSelf: 'center', fontSize: 13 }}>{msg}</span>}
        </div>
      )}
      {sid && !c && <div className="muted">불러오는 중…</div>}
      {sid && c && view === 'intake' && <Intake st={st} intake={intake} setIntake={setIntake} onSave={() => save({ intake })} updated={c.updated_at} />}
      {(!sid || (c && view === 'pick')) && <Picker st={st} intake={c?.intake} picks={c?.picks || []} onPicks={sid ? (picks, note) => save({ picks }, note) : null} />}
      {sid && c && view === 'sum' && <Summary st={st} c={c} />}
    </div>
  );
}

function Intake({ st, intake, setIntake, onSave, updated }) {
  const set = (k, v) => setIntake({ ...intake, [k]: v });
  const setG = (kind, subj, v) => setIntake({ ...intake, [kind]: { ...(intake[kind] || {}), [subj]: v } });
  const area = (k, label, ph, rows = 2) => (
    <label className="ci-field">{label}<textarea rows={rows} placeholder={ph} value={intake[k] || ''} onChange={(e) => set(k, e.target.value)} /></label>
  );
  return (
    <div className="card consult-form">
      <div className="row between wrap" style={{ marginBottom: 10 }}>
        <h2>{st?.name} 초기 상담지</h2>
        <span className="muted" style={{ fontSize: 13 }}>{updated ? `마지막 저장 ${fmtDate(updated.slice(0, 10))}` : '아직 저장 전'}</span>
      </div>
      <div className="form-grid ci-top">
        <label>상담일<input type="date" value={intake.date || ''} onChange={(e) => set('date', e.target.value)} /></label>
        <label>학년<input placeholder="예: 고2 → 예비고3" value={intake.grade || ''} onChange={(e) => set('grade', e.target.value)} /></label>
        <label>계열
          <div className="row" style={{ gap: 4 }}>{['문과', '이과', '예체능', '미정'].map((x) => <button key={x} type="button" className={`small grow ${intake.track === x ? 'primary' : 'ghost'}`} onClick={() => set('track', x)}>{x}</button>)}</div>
        </label>
        <label>목표 (대학·학과·등급)<input placeholder="예: 인서울 경영, 수학 2등급" value={intake.target || ''} onChange={(e) => set('target', e.target.value)} /></label>
      </div>
      <div className="t-label" style={{ marginTop: 16 }}>현재 성적 (등급) <span className="muted" style={{ fontWeight: 400 }}>모의고사 등급으로 과목별 추천 수준이 정해집니다</span></div>
      <div className="tscroll"><table className="ci-grades">
        <thead><tr><th></th>{INTAKE_SUBJECTS.map((x) => <th key={x.key}>{x.key}</th>)}</tr></thead>
        <tbody>
          {[['mock', '모의고사'], ['naesin', '내신']].map(([kind, label]) => (
            <tr key={kind}><th>{label}</th>
              {INTAKE_SUBJECTS.map((x) => (
                <td key={x.key}><select value={intake[kind]?.[x.key] || ''} onChange={(e) => setG(kind, x.key, e.target.value)}>
                  {GRADES.map((g) => <option key={g} value={g}>{g ? `${g}등급` : '-'}</option>)}
                </select></td>
              ))}
            </tr>
          ))}
          <tr><th>추천 수준</th>{INTAKE_SUBJECTS.map((x) => { const l = levelOf(intake.mock?.[x.key]); return <td key={x.key} className="muted" style={{ fontSize: 13 }}>{l ? `${l} (${LEVEL_HINT[l]})` : '-'}</td>; })}</tr>
        </tbody>
      </table></div>
      <div className="ci-areas">
        {area('weak', '과목별 고민·취약한 부분', '예: 수학 3점 실수, 국어 독서 시간 부족')}
        {area('habits', '지금 공부 습관', '예: 평일 하교 후 3시간, 휴대폰 자주 확인')}
        <label className="ci-field">윈터 동안 하루 공부 목표 (시간)<input inputMode="numeric" placeholder="예: 8" value={intake.hours || ''} onChange={(e) => set('hours', e.target.value)} /></label>
        {area('lectureExp', '인강 수강 경험', '예: 현우진 뉴런 듣다가 중단')}
        {area('wish', '학부모님 요청', '예: 수학 등급을 꼭 올리고 싶다')}
        {area('memo', '크쌤 처방 메모', '예: 개념 다시 + 매일 기출 20문항', 3)}
      </div>
      <div className="row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
        <button className="primary" onClick={onSave}>상담지 저장</button>
      </div>
    </div>
  );
}

function Picker({ st, intake, picks, onPicks }) {
  const [group, setGroup] = useState('수학');
  const [sites, setSites] = useState([]);
  const [lv, setLv] = useState('auto');
  const [needs, setNeeds] = useState([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState({ lecture: '', when: '', note: '' });
  const auto = groupLevel(intake, group);
  const level = lv === 'auto' ? auto : lv;
  const naesin = /내신/.test(intake?.target || '') || Object.values(intake?.naesin || {}).some(Boolean) && !Object.values(intake?.mock || {}).some(Boolean);

  const inGroup = useMemo(() => TEACHERS.filter((t) => t.group === group), [group]);
  const needList = useMemo(() => {
    const cnt = {};
    for (const t of inGroup) for (const n of t.needs) cnt[n] = (cnt[n] || 0) + 1;
    return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n]) => n);
  }, [inGroup]);
  const rows = useMemo(() => inGroup
    .filter((t) => !sites.length || sites.includes(t.site))
    .filter((t) => !level || lv === 'all' || t.levels.includes(level))
    .filter((t) => !q || (t.name + t.strength + t.needs.join() + t.subject).includes(q))
    .map((t) => ({ t, s: scoreTeacher(t, { level, needs, naesin }) }))
    .sort((a, b) => b.s - a.s || ORDER[a.t.id] - ORDER[b.t.id]), [inGroup, sites, level, lv, needs, q, naesin]);
  const pickedIds = new Set(picks.map((p) => p.teacherId));
  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  function assign(t) {
    onPicks([...picks.filter((p) => p.teacherId !== t.id), { teacherId: t.id, ...form, lecture: form.lecture || '' }].sort((a, b) => LEC_GROUPS.indexOf(teacher(a.teacherId).group) - LEC_GROUPS.indexOf(teacher(b.teacherId).group)), `${t.name} 배정했어요`);
    setOpen(null);
  }

  return (
    <div className="picker">
      <div className="picker-main">
        <div className="card" style={{ marginBottom: 10 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            {LEC_GROUPS.map((g) => <button key={g} className={`small ${group === g ? 'primary' : 'ghost'}`} onClick={() => { setGroup(g); setNeeds([]); }}>{g} <span style={{ opacity: .6 }}>{TEACHERS.filter((t) => t.group === g).length}</span></button>)}
            <input style={{ width: 200, marginLeft: 'auto' }} placeholder="강사 이름·특징 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="filter-row"><span className="t-label">사이트</span>
            {SITES.map((s) => <button key={s} className={`chipbtn ${sites.includes(s) ? 'on' : ''}`} onClick={() => toggle(sites, setSites, s)}>{s}</button>)}
          </div>
          <div className="filter-row"><span className="t-label">수준</span>
            {st && <button className={`chipbtn ${lv === 'auto' ? 'on' : ''}`} onClick={() => setLv('auto')}>상담지 기준{auto ? ` (${auto})` : ' (등급 없음)'}</button>}
            <button className={`chipbtn ${lv === 'all' ? 'on' : ''}`} onClick={() => setLv('all')}>전체</button>
            {LEVELS.map((l) => <button key={l} className={`chipbtn ${lv === l ? 'on' : ''}`} onClick={() => setLv(l)}>{l} <span className="muted">{LEVEL_HINT[l]}</span></button>)}
          </div>
          <div className="filter-row"><span className="t-label">니즈</span>
            {needList.map((n) => <button key={n} className={`chipbtn ${needs.includes(n) ? 'on' : ''}`} onClick={() => toggle(needs, setNeeds, n)}>{n}</button>)}
          </div>
        </div>
        <div className="muted" style={{ fontSize: 13, margin: '0 4px 8px' }}>{rows.length}명 · 수준과 고른 니즈에 맞는 강사가 위로 옵니다</div>
        <div className="t-cards">
          {rows.map(({ t, s }, i) => (
            <button key={t.id} className={`t-card ${pickedIds.has(t.id) ? 'picked' : ''}`} onClick={() => { setForm({ lecture: '', when: '', note: '', ...(picks.find((p) => p.teacherId === t.id) || {}) }); setOpen(t); }}>
              <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                <TeacherPhoto t={t} size={56} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 6 }}><b style={{ fontSize: 17 }}>{t.name}</b>{(level || needs.length) && i < 3 && s >= 3 ? <span className="rec">추천</span> : null}{pickedIds.has(t.id) && <span className="rec on">배정됨</span>}</div>
                  <div className="row wrap" style={{ gap: 4, marginTop: 3 }}><SiteBadge site={t.site} /><CheckBadge t={t} short />{t.subject !== t.group && <span className="badge" style={{ fontSize: 12, padding: '2px 7px' }}>{t.subject}</span>}</div>
                </div>
              </div>
              <div className="t-strength">{t.strength}</div>
              <div className="row wrap" style={{ gap: 4 }}>{t.levels.map((l) => <span key={l} className={`lv-tag ${l === level ? 'hit' : ''}`}>{l}</span>)}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{t.price || ''}{t.cur?.length ? ` · 커리큘럼 ${t.cur.length}단계` : ''}</div>
            </button>
          ))}
        </div>
      </div>
      {onPicks && (
        <div className="picker-side card">
          <h3>{st?.name}에게 배정한 인강</h3>
          {!picks.length && <div className="muted" style={{ fontSize: 14, marginTop: 8 }}>강사 카드를 눌러 상세를 보고 배정하세요. 배정한 인강은 학생 화면과 학부모 리포트에 보입니다.</div>}
          {picks.map((p) => { const t = teacher(p.teacherId); if (!t) return null; return (
            <div key={p.teacherId} className="pick-row">
              <TeacherPhoto t={t} size={40} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div><b>{t.name}</b> <span className="muted" style={{ fontSize: 12 }}>{t.site} · {t.subject}</span></div>
                <div style={{ fontSize: 13 }}>{p.lecture || <span className="muted">강좌 미정</span>}{p.when ? <span className="muted"> · {p.when}</span> : null}</div>
                {p.note && <div className="muted" style={{ fontSize: 12 }}>{p.note}</div>}
              </div>
              <div className="pick-btns">
                <button className="small ghost" onClick={() => { setForm({ lecture: '', when: '', note: '', ...p }); setOpen(t); }}>수정</button>
                <button className="small ghost" onClick={() => onPicks(picks.filter((x) => x.teacherId !== p.teacherId), `${t.name} 뺐어요`)}>빼기</button>
              </div>
            </div>
          ); })}
        </div>
      )}
      {open && (
        <TeacherDetail t={open} onClose={() => setOpen(null)}>
          {onPicks && (
            <div className="assign-box">
              <b>{st?.name}에게 배정</b>
              <div className="form-grid" style={{ gridTemplateColumns: '1.4fr 1fr', marginTop: 8 }}>
                <label>들을 강좌<LectureSelect key={open.id} t={open} value={form.lecture} onChange={(v) => setForm({ ...form, lecture: v })} /></label>
                <label>시작<input placeholder="예: 1월 1주부터" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} /></label>
              </div>
              <label className="ci-field" style={{ marginTop: 8 }}>학생에게 줄 한 줄 (선택)<input placeholder="예: 하루 2강, 쎈 B단계 병행" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
              <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
                <button className="primary" onClick={() => assign(open)}>{pickedIds.has(open.id) ? '배정 내용 저장' : '이 강사 배정'}</button>
              </div>
            </div>
          )}
        </TeacherDetail>
      )}
    </div>
  );
}

function Summary({ st, c }) {
  const it = c.intake || {};
  const picks = c.picks || [];
  return (
    <div className="card consult-sum">
      <div className="row between"><h2>{st?.name} 상담 요약</h2><button className="small ghost" onClick={() => window.print()}>인쇄</button></div>
      <div className="muted" style={{ marginTop: 4 }}>{it.date ? fmtDate(it.date) : ''} · {it.grade} {it.track ? `· ${it.track}` : ''}</div>
      {it.target && <div style={{ fontSize: 18, fontWeight: 700, margin: '12px 0' }}>목표: {it.target}</div>}
      <table className="ci-grades" style={{ margin: '8px 0 14px' }}>
        <thead><tr><th></th>{INTAKE_SUBJECTS.map((x) => <th key={x.key}>{x.key}</th>)}</tr></thead>
        <tbody>{[['mock', '모의고사'], ['naesin', '내신']].map(([k, l]) => <tr key={k}><th>{l}</th>{INTAKE_SUBJECTS.map((x) => <td key={x.key}>{it[k]?.[x.key] || '-'}</td>)}</tr>)}</tbody>
      </table>
      {[['weak', '고민·취약'], ['habits', '공부 습관'], ['hours', '하루 목표(시간)'], ['lectureExp', '인강 경험'], ['wish', '학부모 요청'], ['memo', '크쌤 처방']].filter(([k]) => it[k]).map(([k, l]) => (
        <div key={k} className="sum-row"><span className="t-label">{l}</span><span style={{ whiteSpace: 'pre-wrap' }}>{it[k]}</span></div>
      ))}
      <h3 style={{ marginTop: 18 }}>인강 처방</h3>
      {!picks.length && <div className="muted">아직 배정한 인강이 없습니다.</div>}
      {picks.map((p) => { const t = teacher(p.teacherId); if (!t) return null; return (
        <div key={p.teacherId} className="pick-row">
          <TeacherPhoto t={t} size={44} />
          <div className="grow"><b>{t.subject} · {t.name}</b> <span className="muted">({t.site})</span>
            <div style={{ fontSize: 14 }}>{p.lecture}{p.when ? ` · ${p.when}` : ''}{p.note ? ` · ${p.note}` : ''}</div>
            <div className="muted" style={{ fontSize: 13 }}>{t.strength}</div>
          </div>
        </div>
      ); })}
    </div>
  );
}
