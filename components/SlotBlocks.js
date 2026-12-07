// 오늘 11칸: 칸마다 시작 시각을 아래에, 묶음(자습·특강·개인·자율) 이름을 위에 표시
// 끝낸 칸 = 과목 색으로 채움, 계획만 적은 칸 = 과목 색 테두리, 진행 중 = 굵은 테두리
import { subjectColor, SUBJECT_EMOJI } from '@/lib/config';

const GROUP = { core: '자습', lecture: '특강·개인', self: '자율' };

export default function SlotBlocks({ slots, running, size = 34, legend = true }) {
  const done = slots.filter((s) => s.summary.count > 0 && running?.slot !== s.no).length;
  const groups = [];
  for (const s of slots) {
    const g = groups[groups.length - 1];
    if (g && g.type === s.type) g.items.push(s); else groups.push({ type: s.type, items: [s] });
  }
  return (
    <div>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {groups.map((g) => (
          <div key={g.type}>
            <div style={{ fontSize: 12, color: 'var(--sub)', marginBottom: 4 }}>{GROUP[g.type]}</div>
            <div className="row" style={{ gap: 5 }}>
              {g.items.map((s) => {
                const c = s.plan?.subject ? subjectColor(s.plan.subject) : '#9aa4b2';
                const isRun = running?.slot === s.no;
                const isDone = s.summary.count > 0 && !isRun;
                const st = isDone ? { background: c, color: '#fff' }
                  : isRun ? { background: `${c}22`, boxShadow: `inset 0 0 0 3px ${c}` }
                    : s.plan?.subject ? { background: '#fff', boxShadow: `inset 0 0 0 1.5px ${c}99`, opacity: 0.9 } : { background: '#eef0f3' };
                return (
                  <div key={s.no} style={{ textAlign: 'center' }}>
                    <span title={`${s.start} ${s.label}`} style={{ width: size, height: size, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.45, ...st }}>
                      {s.plan?.subject ? (SUBJECT_EMOJI[s.plan.subject] || '') : isDone ? '✓' : ''}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--sub)', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{Number(s.start.slice(0, 2))}시</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {legend && (
        <div className="row wrap" style={{ gap: 14, fontSize: 13, marginTop: 8, color: 'var(--sub)' }}>
          <span><b style={{ color: 'var(--text)' }}>{slots.length}칸 중 {done}칸</b> 끝냄{running ? ' · 1칸 공부 중' : ''}</span>
          <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 12, borderRadius: 3, background: '#3866f2', display: 'inline-block' }} />끝낸 칸</span>
          <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 12, borderRadius: 3, boxShadow: 'inset 0 0 0 1.5px #3866f2', display: 'inline-block' }} />계획만 적은 칸</span>
        </div>
      )}
    </div>
  );
}
