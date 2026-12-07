// 시계 모양 타이머: 바깥 테두리 + 눈금 60개 + 50분 기준 진행 호 + 가운데 큰 숫자
import { fmtClock } from '@/lib/config';

// rest=true: 쉬는 시간 모드. sec = 남은 초, 회색 호가 줄어듦
export default function ClockTimer({ sec = 0, color = '#3866f2', running = false, size = 360, full = 50 * 60, rest = false, caption }) {
  const c = size / 2, R = c - 30, ring = R - 16;
  const circ = 2 * Math.PI * ring;
  const p = Math.max(0, Math.min(1, sec / full));
  const on = running || rest;
  if (rest) color = '#8a94a3';
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0;
    return <line key={i} x1={c + Math.sin(a) * (R + 8)} y1={c - Math.cos(a) * (R + 8)} x2={c + Math.sin(a) * (R + (big ? 20 : 14))} y2={c - Math.cos(a) * (R + (big ? 20 : 14))}
      stroke={on && i / 60 <= p ? color : '#c9cfd8'} strokeWidth={big ? 3 : 1.5} strokeLinecap="round" />;
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size, display: 'block', margin: '0 auto' }} role="img" aria-label={`타이머 ${fmtClock(sec)}`}>
      <circle cx={c} cy={c} r={c - 4} fill="#fff" stroke="#191f28" strokeWidth="6" />
      {ticks}
      <circle cx={c} cy={c} r={ring} fill="none" stroke="#eef0f3" strokeWidth="16" />
      <circle cx={c} cy={c} r={ring} fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"
        strokeDasharray={`${circ * p} ${circ}`} transform={`rotate(-90 ${c} ${c})`} opacity={on && p > 0.004 ? 1 : 0} />
      <text x={c} y={c + 4} textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.2} fontWeight="800" letterSpacing="-2"
        fill={on ? '#191f28' : '#c4cad3'} style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtClock(sec)}</text>
      <text x={c} y={c + size * 0.16} textAnchor="middle" fontSize="15" fill="#6b7684">{caption || (running ? `50분 중 ${Math.min(100, Math.round(p * 100))}%` : '50분 한 칸')}</text>
    </svg>
  );
}
