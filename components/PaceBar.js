// 두 달 계획 한 줄: 진척 막대 + '오늘까지 계획대로면' 기준선
import { subjectColor, subj } from '@/lib/config';

export function paceText(pct, period) {
  if (!period?.started) return { text: '윈터스쿨 시작 전', color: 'var(--muted)' };
  const gap = pct - period.expectedPct;
  if (gap >= 0) return { text: gap === 0 ? '계획대로' : `계획보다 ${gap}%p 앞섬`, color: 'var(--green)' };
  return { text: `계획보다 ${-gap}%p 뒤처짐`, color: 'var(--amber)' };
}

export default function PaceBar({ item, period, compact = false }) {
  const c = subjectColor(item.subject);
  const p = paceText(item.pct, period);
  return (
    <div style={{ padding: compact ? '6px 0' : '12px 0', borderTop: compact ? 0 : '1px solid var(--line)' }}>
      <div className="row between" style={{ fontSize: compact ? 14 : 15, marginBottom: 7, gap: 8 }}>
        <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{compact ? `${subj(item.subject)} · ` : ''}{item.title}</span>
        <span className="num" style={{ whiteSpace: 'nowrap' }}>{!compact && <>{item.done} / {item.total}{item.unit} · </>}<b style={{ color: c }}>{item.pct}%</b></span>
      </div>
      <div style={{ position: 'relative' }}>
        <div className="pbar" style={{ height: compact ? 8 : 10 }}><span style={{ width: `${item.pct}%`, background: c }} /></div>
        {period?.started && <span title="오늘까지 계획대로면" style={{ position: 'absolute', top: -4, bottom: -4, width: 2, borderRadius: 2, background: 'var(--navy)', left: `calc(${Math.min(100, period.expectedPct)}% - 1px)` }} />}
      </div>
      <div style={{ fontSize: 13, marginTop: 6, color: p.color, fontWeight: 600 }}>{p.text}{period?.started && !compact ? <span className="muted" style={{ fontWeight: 400 }}> · 계획대로면 {period.expectedPct}%</span> : null}</div>
    </div>
  );
}
