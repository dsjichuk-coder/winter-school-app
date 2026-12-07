// 학생 캐릭터 8종 (단순한 평면 일러스트, SVG)
const C = {
  bear: { base: '#b98a62', light: '#e8cfb4' },
  cat: { base: '#8d96a8', light: '#e6e9ef' },
  rabbit: { base: '#f2e6e9', light: '#ffffff', inner: '#f6b9c6' },
  fox: { base: '#ee8a3c', light: '#fff4e8' },
  penguin: { base: '#2f3a52', light: '#ffffff' },
  owl: { base: '#9a7b5f', light: '#f3e6d3' },
  frog: { base: '#5cbf6a', light: '#e9f8df' },
  chick: { base: '#ffcd3c', light: '#fff3c4' },
};

const BG = { bear: '#f3e6d8', cat: '#eceff4', rabbit: '#fbe6ec', fox: '#fde7d4', penguin: '#e2ebf7', owl: '#f1e7da', frog: '#e2f4da', chick: '#fff1c2' };

export default function Character({ kind = 'bear', size = 64, bg = true }) {
  const c = C[kind] || C.bear;
  const eye = '#1f2433';
  const face = (
    <>
      <circle cx="40" cy="56" r="3.6" fill={eye} />
      <circle cx="60" cy="56" r="3.6" fill={eye} />
      <ellipse cx="33" cy="66" rx="5" ry="3" fill="#ff8fa3" opacity=".45" />
      <ellipse cx="67" cy="66" rx="5" ry="3" fill="#ff8fa3" opacity=".45" />
    </>
  );
  let ears = null, extra = null, head = <circle cx="50" cy="58" r="30" fill={c.base} />;
  switch (kind) {
    case 'bear':
      ears = <><circle cx="26" cy="34" r="10" fill={c.base} /><circle cx="74" cy="34" r="10" fill={c.base} /><circle cx="26" cy="34" r="5" fill={c.light} /><circle cx="74" cy="34" r="5" fill={c.light} /></>;
      extra = <><ellipse cx="50" cy="67" rx="11" ry="8" fill={c.light} /><ellipse cx="50" cy="63.5" rx="4" ry="2.8" fill={eye} /></>;
      break;
    case 'cat':
      ears = <><path d="M24 44 L28 18 L46 32 Z" fill={c.base} /><path d="M76 44 L72 18 L54 32 Z" fill={c.base} /><path d="M29 38 L31 25 L40 32 Z" fill="#f6b9c6" /><path d="M71 38 L69 25 L60 32 Z" fill="#f6b9c6" /></>;
      extra = <><path d="M47 63 L53 63 L50 66.5 Z" fill="#e0748a" /><path d="M22 64 L36 65 M22 70 L36 68 M78 64 L64 65 M78 70 L64 68" stroke="#5d6576" strokeWidth="1.4" strokeLinecap="round" /></>;
      break;
    case 'rabbit':
      ears = <><ellipse cx="38" cy="22" rx="8" ry="20" fill={c.base} /><ellipse cx="62" cy="22" rx="8" ry="20" fill={c.base} /><ellipse cx="38" cy="23" rx="3.6" ry="14" fill={c.inner} /><ellipse cx="62" cy="23" rx="3.6" ry="14" fill={c.inner} /></>;
      head = <circle cx="50" cy="60" r="28" fill={c.base} stroke="#e3d3d8" strokeWidth="1.5" />;
      extra = <><path d="M47 64 L53 64 L50 67 Z" fill="#e0748a" /><path d="M50 67 L50 71" stroke="#c6a0aa" strokeWidth="1.4" /></>;
      break;
    case 'fox':
      ears = <><path d="M22 46 L26 14 L46 32 Z" fill={c.base} /><path d="M78 46 L74 14 L54 32 Z" fill={c.base} /><path d="M27 38 L29 22 L39 31 Z" fill="#2b2b33" opacity=".75" /><path d="M73 38 L71 22 L61 31 Z" fill="#2b2b33" opacity=".75" /></>;
      extra = <><path d="M24 60 Q50 96 76 60 Q62 72 50 72 Q38 72 24 60 Z" fill={c.light} /><ellipse cx="50" cy="68" rx="3.6" ry="2.6" fill={eye} /></>;
      break;
    case 'penguin':
      head = <><circle cx="50" cy="56" r="32" fill={c.base} /><ellipse cx="50" cy="62" rx="22" ry="20" fill={c.light} /></>;
      extra = <path d="M44 66 L56 66 L50 73 Z" fill="#ffad33" />;
      break;
    case 'owl':
      ears = <><path d="M24 40 L24 22 L40 32 Z" fill={c.base} /><path d="M76 40 L76 22 L60 32 Z" fill={c.base} /></>;
      extra = <><circle cx="39" cy="55" r="10" fill={c.light} /><circle cx="61" cy="55" r="10" fill={c.light} /><path d="M46 64 L54 64 L50 71 Z" fill="#f0a23a" /></>;
      break;
    case 'frog':
      ears = <><circle cx="33" cy="34" r="12" fill={c.base} /><circle cx="67" cy="34" r="12" fill={c.base} /><circle cx="33" cy="34" r="7" fill="#fff" /><circle cx="67" cy="34" r="7" fill="#fff" /></>;
      head = <ellipse cx="50" cy="60" rx="33" ry="27" fill={c.base} />;
      extra = <path d="M38 68 Q50 76 62 68" stroke="#2c6b36" strokeWidth="2.2" fill="none" strokeLinecap="round" />;
      break;
    case 'chick':
      ears = <path d="M46 30 Q48 20 52 28 Q55 20 56 30" stroke={c.base} strokeWidth="4" fill="none" strokeLinecap="round" />;
      extra = <path d="M44 64 L56 64 L50 71 Z" fill="#f08a24" />;
      break;
  }
  const eyes = kind === 'frog'
    ? <><circle cx="33" cy="35" r="3.6" fill={eye} /><circle cx="67" cy="35" r="3.6" fill={eye} /><ellipse cx="30" cy="62" rx="5" ry="3" fill="#ff8fa3" opacity=".4" /><ellipse cx="70" cy="62" rx="5" ry="3" fill="#ff8fa3" opacity=".4" /></>
    : face;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {bg && <circle cx="50" cy="50" r="50" fill={BG[kind] || '#eef1f6'} />}
      {ears}{head}{extra}{eyes}
    </svg>
  );
}
