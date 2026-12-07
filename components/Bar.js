// 진행 바: value/self 는 초, max 는 초, marks 는 [{at: 초, label}]
export default function Bar({ label, value, self = 0, max, marks = [], right }) {
  const pct = (v) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <div>
      <div className="barlabel"><span>{label}</span><span>{right}</span></div>
      <div className="bar">
        <div className="fill" style={{ width: pct(value) }} />
        {self > 0 && <div className="fill self" style={{ left: pct(value - self), width: `calc(${pct(value)} - ${pct(value - self)})`, borderRadius: 0 }} />}
        {marks.map((m) => (
          <span key={m.label}>
            <span className="mark" style={{ left: pct(m.at) }} />
            <span className="marklabel" style={{ left: pct(m.at) }}>{m.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
