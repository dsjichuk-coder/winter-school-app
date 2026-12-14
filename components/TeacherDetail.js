'use client';
import { useState } from 'react';
// 인강 강사 상세 (관리자 상담 화면·학생 화면 공용)
import { LEVEL_HINT, CHECK_LABEL, isOpenLec, shortDate } from '@/lib/lecmeta';

export function TeacherPhoto({ t, size = 64 }) {
  return t.photo
    ? <img src={`/t/${t.id}.jpg`} alt="" className="t-photo" style={{ width: size, height: size }} />
    : <div className="t-photo t-nophoto" style={{ width: size, height: size, fontSize: size * 0.4 }}>{t.name.slice(0, 1)}</div>;
}

export function SiteBadge({ site }) {
  return <span className={`site-badge site-${{ EBSi: 'ebs', 대성마이맥: 'ds', 메가스터디: 'mega', 이투스: 'etoos' }[site] || 'x'}`}>{site}</span>;
}

export function Curriculum({ t }) {
  if (!t.cur?.length) return t.course ? <div className="t-course">{t.course}</div> : <div className="muted">커리큘럼 정보 없음 (공식 페이지 확인)</div>;
  const groups = [];
  for (const r of t.cur) {
    const [sec, a, b, c] = r;
    let g = groups[groups.length - 1];
    if (!g || g.sec !== sec) { g = { sec, rows: [] }; groups.push(g); }
    g.rows.push([a, b, c]);
  }
  return (
    <div className="t-cur">
      {t.curTitle && <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>{t.curTitle}</div>}
      {groups.map((g, i) => (
        <div key={i} style={{ marginBottom: 8 }}>
          {g.sec && <div className="t-cur-sec">{g.sec}</div>}
          {g.rows.map(([a, b, c], k) => (
            <div key={k} className="t-cur-row">
              <span className="t-cur-step">{a}</span>
              <span className="grow"><b>{b}</b>{c ? <span className="muted"> · {c}</span> : null}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function CheckBadge({ t, short }) {
  const c = t.chk && CHECK_LABEL[t.chk.v];
  if (!c) return null;
  return <span className={`badge ${c[1]}`} style={short ? { fontSize: 12, padding: '2px 8px' } : null}>{c[0]}</span>;
}

// 공식 사이트에서 확인한 강좌 목록
export function OfficialLectures({ t }) {
  const lec = t.lec || [];
  return (
    <div className="off-lec">
      <div className="row wrap" style={{ gap: 6, alignItems: 'center' }}>
        <CheckBadge t={t} />
        {t.chk?.date && <span className="muted" style={{ fontSize: 13 }}>{shortDate(t.chk.date)} 공식 사이트 확인</span>}
      </div>
      {t.chk?.note && <div className="off-note">{t.chk.note}</div>}
      {lec.length > 0 ? (
        <div style={{ marginTop: 6 }}>
          {lec.map((l, i) => (
            <div key={i} className="off-row">
              <span className={`lec-st ${isOpenLec(l) ? 'on' : ''}`}>{l[1]}</span>
              <span className="grow"><b>{l[0]}</b>{l[2] ? <span className="muted"> · {l[2]}</span> : null}</span>
              {l[3] && <span className="muted" style={{ whiteSpace: 'nowrap' }}>{l[3]}</span>}
            </div>
          ))}
        </div>
      ) : <div className="muted" style={{ marginTop: 6 }}>공식 사이트에서 찾은 강좌가 없어요.</div>}
    </div>
  );
}

// 배정할 강좌 고르기: 공식 강좌(열린 것 먼저) → 커리큘럼 단계 → 직접 입력
export function LectureSelect({ t, value, onChange }) {
  const lec = t.lec || [];
  const openL = lec.filter(isOpenLec).map((l) => l[0]);
  const doneL = lec.filter((l) => !isOpenLec(l)).map((l) => l[0]);
  const curL = [...new Set((t.cur || []).map((r) => r[2]).filter(Boolean))].filter((c) => !lec.some((l) => l[0] === c));
  const all = [...openL, ...doneL, ...curL];
  const custom = value && !all.includes(value);
  const [typing, setTyping] = useState(custom);
  const sel = typing || custom ? '__custom' : value || '';
  return (
    <>
      <select value={sel} onChange={(e) => { const v = e.target.value; if (v === '__custom') { setTyping(true); onChange(''); } else { setTyping(false); onChange(v); } }}>
        <option value="">강좌를 고르세요</option>
        {openL.length > 0 && <optgroup label="지금 열린 강좌 (진행·제작중)">{openL.map((x) => <option key={'o' + x} value={x}>{x}</option>)}</optgroup>}
        {doneL.length > 0 && <optgroup label="완강된 강좌 (바로 전 강 수강 가능)">{doneL.map((x) => <option key={'d' + x} value={x}>{x}</option>)}</optgroup>}
        {curL.length > 0 && <optgroup label="2028 커리큘럼 단계 (아직 안 열린 것 포함)">{curL.map((x) => <option key={'c' + x} value={x}>{x}</option>)}</optgroup>}
        <option value="__custom">직접 입력</option>
      </select>
      {sel === '__custom' && <input style={{ marginTop: 6 }} autoFocus placeholder="강좌 이름을 적어 주세요" value={value} onChange={(e) => onChange(e.target.value)} />}
    </>
  );
}

export default function TeacherDetail({ t, onClose, children, full = true }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ gap: 16, alignItems: 'flex-start' }}>
          <TeacherPhoto t={t} size={88} />
          <div className="grow">
            <div className="row wrap" style={{ gap: 6 }}><SiteBadge site={t.site} /><span className="badge">{t.subject}</span><span className="badge">{t.kind}</span><CheckBadge t={t} /></div>
            <h2 style={{ margin: '6px 0 4px' }}>{t.name}</h2>
            <div style={{ fontSize: 15 }}>{t.strength}</div>
          </div>
          <button className="ghost small" onClick={onClose}>닫기</button>
        </div>
        {children}
        <div className="t-grid">
          <div><div className="t-label">추천 수준</div>
            <div className="row wrap" style={{ gap: 4 }}>{t.levels.map((l) => <span key={l} className="lv-tag">{l}<span className="muted"> {LEVEL_HINT[l]}</span></span>)}</div>
            {full && t.levelText && <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{t.levelText}</div>}
          </div>
          {full && <div><div className="t-label">이런 학생에게</div><div className="row wrap" style={{ gap: 4 }}>{t.needs.map((n) => <span key={n} className="need-tag">{n}</span>)}</div></div>}
          {t.price && <div><div className="t-label">가격(단과)</div><div>{t.price}</div></div>}
        </div>
        {t.lec && (<>
          <div className="t-label" style={{ marginTop: 14 }}>공식 사이트 강좌</div>
          <OfficialLectures t={t} />
        </>)}
        <div className="t-label" style={{ marginTop: 14 }}>2028 커리큘럼</div>
        <Curriculum t={t} />
        {full && t.cur?.length > 0 && t.course && <div className="t-course" style={{ marginTop: 8 }}><b>단계별 강좌·가격</b> {t.course}</div>}
        {full && t.rep && (
          <>
            <div className="t-label" style={{ marginTop: 14 }}>수강생 평판</div>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>{t.rep}</div>
            {t.repSrc?.length > 0 && <div className="row wrap" style={{ gap: 8, marginTop: 4, fontSize: 13 }}>{t.repSrc.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer">출처 {i + 1}</a>)}</div>}
          </>
        )}
        {full && t.note && <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>※ {t.note}</div>}
        {t.url && <div style={{ marginTop: 12 }}><a href={t.url} target="_blank" rel="noreferrer">공식 강사 페이지 열기 →</a></div>}
      </div>
    </div>
  );
}
