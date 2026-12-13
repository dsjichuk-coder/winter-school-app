'use client';
// 학생·학부모 화면: 크쌤이 골라준 인강
import { useState } from 'react';
import TeacherDetail, { TeacherPhoto, SiteBadge } from './TeacherDetail';

export default function MyLectures({ items, title = '크쌤이 골라준 인강', parent = false }) {
  const [open, setOpen] = useState(null);
  if (!items?.length) return null;
  return (
    <div className="card my-lec">
      <div className="row between"><h3>{title}</h3><span className="muted" style={{ fontSize: 13 }}>{parent ? '상담 후 크쌤이 정한 과목별 인강입니다' : '눌러서 커리큘럼 보기'}</span></div>
      <div className="my-lec-list">
        {items.map((p) => (
          <button key={p.id} className="my-lec-item" onClick={() => setOpen(p)}>
            <TeacherPhoto t={p} size={52} />
            <div className="grow" style={{ minWidth: 0, textAlign: 'left' }}>
              <div className="row" style={{ gap: 6 }}><span className="badge" style={{ fontSize: 12, padding: '2px 8px' }}>{p.subject}</span><b>{p.name}</b><SiteBadge site={p.site} /></div>
              <div style={{ fontSize: 14, marginTop: 3 }}>{p.lecture || p.strength}</div>
              {(p.when || p.note) && <div className="muted" style={{ fontSize: 13 }}>{[p.when, p.note].filter(Boolean).join(' · ')}</div>}
            </div>
          </button>
        ))}
      </div>
      {open && <TeacherDetail t={open} full={false} onClose={() => setOpen(null)}>
        {(open.lecture || open.when || open.note) && <div className="assign-box"><b>크쌤 처방</b><div style={{ marginTop: 4 }}>{[open.lecture, open.when, open.note].filter(Boolean).join(' · ')}</div></div>}
      </TeacherDetail>}
    </div>
  );
}
