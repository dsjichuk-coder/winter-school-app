// 오늘 과목별 순공: 누르지 않아도 보이게 큰 숫자 + 과목 색 막대
import { subjectColor, subj, fmtDur } from '@/lib/config';

export function subjectTotals(slots, running, delta = 0) {
  const m = {};
  for (const s of slots) {
    const k = s.plan?.subject || '기타';
    let t = s.summary.total || 0;
    if (running?.slot === s.no) t += delta;
    if (t > 0) m[k] = (m[k] || 0) + t;
  }
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

export default function SubjectTimes({ items, big = true }) {
  if (!items.length) return <div className="muted" style={{ fontSize: 14 }}>공부를 시작하면 과목별 시간이 여기 쌓여요.</div>;
  const max = Math.max(...items.map((x) => x[1]));
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.map(([k, t]) => (
        <div key={k}>
          <div className="row between" style={{ alignItems: 'baseline' }}>
            <span style={{ fontWeight: 700, color: subjectColor(k), fontSize: big ? 17 : 15 }}>{subj(k)}</span>
            <b style={{ fontSize: big ? 24 : 18, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.5px' }}>{fmtDur(t)}</b>
          </div>
          <div style={{ height: 8, background: '#eef0f3', borderRadius: 6, marginTop: 4 }}>
            <div style={{ width: `${Math.max(4, (t / max) * 100)}%`, height: '100%', background: subjectColor(k), borderRadius: 6 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
