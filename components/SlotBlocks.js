// 오늘 11칸 블록: 끝낸 칸은 과목 색으로 채움
import { subjectColor, SUBJECT_EMOJI } from '@/lib/config';

export default function SlotBlocks({ slots, running, size = 34 }) {
  const done = slots.filter((s) => s.summary.count > 0 && running?.slot !== s.no).length;
  return (
    <div>
      <div className="row" style={{ gap: 5, flexWrap: 'wrap' }}>
        {slots.map((s, i) => {
          const c = s.plan?.subject ? subjectColor(s.plan.subject) : '#9aa4b2';
          const isRun = running?.slot === s.no;
          const isDone = s.summary.count > 0 && !isRun;
          const gap = i > 0 && slots[i - 1].type !== s.type;
          const st = isDone ? { background: c, color: '#fff' }
            : isRun ? { background: `${c}22`, boxShadow: `inset 0 0 0 2.5px ${c}` }
              : s.plan?.subject ? { background: '#fff', boxShadow: `inset 0 0 0 1.5px ${c}66` } : { background: '#eef0f3' };
          return (
            <span key={s.no} title={`${s.start} ${s.label}`} style={{ width: size, height: size, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.45, marginLeft: gap ? 8 : 0, ...st }}>
              {isDone || isRun ? (SUBJECT_EMOJI[s.plan?.subject] || '') : ''}
            </span>
          );
        })}
      </div>
      <div style={{ fontSize: 14, marginTop: 8, color: 'var(--sub)' }}><b style={{ color: 'var(--text)' }}>{slots.length}칸 중 {done}칸</b> 끝냄{running ? ' · 1칸 진행 중' : ''}</div>
    </div>
  );
}
