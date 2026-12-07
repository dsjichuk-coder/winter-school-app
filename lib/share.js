'use client';
import { ACADEMY_NAME, MONTH_GOALS, fmtDur, fmtDate, hm } from './config';

export function checkinText(n, report) {
  return `[${ACADEMY_NAME}] ${n.student.name} 학생이 ${hm(report.attendance?.check_in)}에 등원했습니다. 휴대폰 제출 후 오늘 공부 계획을 작성합니다.`;
}

export function reportText(report, origin) {
  const r = report;
  const lines = [
    `[${ACADEMY_NAME} 일일 리포트] ${fmtDate(r.date)} ${r.student.name}`,
    `등원 ${hm(r.attendance?.check_in) || '-'} · 하원 ${hm(r.attendance?.check_out) || '-'}`,
    `오늘 순공 ${fmtDur(r.today.total)}${r.today.self ? ` (16시 이후 자율 ${fmtDur(r.today.self)} 포함)` : ''}`,
    `평균 완성도 ${r.today.avgCompletion ?? '-'}%`,
    r.attendance?.day_goal ? `오늘의 목표: ${r.attendance.day_goal}` : null,
    r.attendance?.reflection ? `오늘 느낀 점: ${r.attendance.reflection}` : null,
    r.attendance?.coach_note ? `크쌤 한마디: ${r.attendance.coach_note}` : null,
    r.classAvg != null ? `함께한 학생 평균 순공 ${fmtDur(r.classAvg)}` : null,
    `이번 달 누적 ${fmtDur(r.month.total)} / 목표 ${nextGoal(r.month.total)}시간`,
    '',
    `자세히 보기 ${origin}/r/${r.student.report_token}?date=${r.date}`,
  ];
  return lines.filter((x) => x !== null).join('\n');
}

function nextGoal(sec) {
  const h = sec / 3600;
  return MONTH_GOALS.find((g) => h < g) || MONTH_GOALS[MONTH_GOALS.length - 1];
}

// 학부모에게 보낼 리포트 이미지 (1080x1350 PNG)
export async function reportImage(r) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const F = (w, s) => `${w} ${s}px 'Pretendard','Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif`;
  g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1f2a44'; g.fillRect(0, 0, W, 250);
  g.fillStyle = '#fff'; g.font = F(600, 34); g.fillText(`${ACADEMY_NAME} 일일 리포트`, 64, 90);
  g.font = F(800, 64); g.fillText(`${r.student.name}`, 64, 180);
  g.font = F(500, 34); g.fillStyle = 'rgba(255,255,255,.75)';
  g.fillText(`${fmtDate(r.date)}  ·  등원 ${hm(r.attendance?.check_in) || '-'}  ·  하원 ${hm(r.attendance?.check_out) || '-'}`, 64, 225);

  const card = (x, y, w, h) => { g.fillStyle = '#fff'; round(g, x, y, w, h, 28); g.fill(); };
  card(48, 290, 984, 270);
  g.fillStyle = '#6b7489'; g.font = F(500, 32); g.fillText('오늘 순공 시간', 96, 360);
  g.fillStyle = '#2f6fed'; g.font = F(800, 92); g.fillText(fmtDur(r.today.total), 96, 470);
  g.fillStyle = '#6b7489'; g.font = F(500, 30);
  const sub = [`평균 완성도 ${r.today.avgCompletion ?? '-'}%`, r.today.self ? `자율 ${fmtDur(r.today.self)} 포함` : null, r.classAvg != null ? `함께한 학생 평균 ${fmtDur(r.classAvg)}` : null].filter(Boolean).join('  ·  ');
  g.fillText(sub, 96, 525);

  // 칸별
  card(48, 590, 984, 470);
  g.fillStyle = '#1d2433'; g.font = F(700, 32); g.fillText('칸별 기록', 96, 650);
  const rows = r.slots.filter((s) => s.summary.count || (s.plan && s.plan.subject));
  let y = 705;
  if (!rows.length) { g.fillStyle = '#6b7489'; g.font = F(500, 28); g.fillText('기록 없음', 96, y); }
  rows.slice(0, 9).forEach((s) => {
    g.font = F(600, 28); g.fillStyle = s.type === 'self' ? '#7c5cf0' : '#1d2433';
    g.fillText(s.start, 96, y);
    g.fillStyle = '#1d2433'; g.font = F(500, 28);
    const label = [s.plan?.subject, s.plan?.material].filter(Boolean).join(' · ') || s.label;
    g.fillText(clip(g, label, 470), 200, y);
    g.fillStyle = '#6b7489';
    g.fillText(s.summary.count ? fmtDur(s.summary.total) : '-', 700, y);
    if (s.summary.avgCompletion != null) {
      g.fillStyle = '#e8efff'; round(g, 860, y - 30, 130, 40, 20); g.fill();
      g.fillStyle = '#2f6fed'; g.font = F(700, 26); g.fillText(`${s.summary.avgCompletion}%`, 890, y);
    }
    y += 40;
  });

  // 월 누적
  card(48, 1090, 984, 200);
  g.fillStyle = '#1d2433'; g.font = F(700, 32); g.fillText(`이번 달 누적 ${fmtDur(r.month.total)}`, 96, 1150);
  const max = 110 * 3600, bx = 96, bw = 888, by = 1190;
  g.fillStyle = '#e9edf5'; round(g, bx, by, bw, 30, 15); g.fill();
  g.fillStyle = '#2f6fed'; round(g, bx, by, Math.max(30, bw * Math.min(1, r.month.total / max)), 30, 15); g.fill();
  MONTH_GOALS.forEach((h) => {
    const x = bx + bw * (h * 3600 / max);
    g.fillStyle = '#1f2a44'; g.fillRect(x - 2, by - 8, 4, 46);
    g.font = F(600, 24); g.fillText(`${h}시간`, x - 40, by + 74);
  });
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

function clip(g, t, w) {
  if (g.measureText(t).width <= w) return t;
  while (t.length && g.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t + '…';
}
function round(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// 휴대폰 공유창(카카오톡 선택)으로 보내기. 공유 미지원이면 문구를 복사.
export async function shareToKakao({ text, blob, filename = 'report.png' }) {
  const files = blob ? [new File([blob], filename, { type: 'image/png' })] : [];
  // 카카오톡이 사진과 함께 보낸 글을 빼먹는 경우가 있어, 문구를 미리 복사해 둠
  try { await navigator.clipboard?.writeText(text); } catch {}
  if (navigator.share) {
    if (files.length && navigator.canShare?.({ files })) {
      await navigator.share({ files, text });
      return 'shared-image';
    }
    await navigator.share({ text });
    return 'shared';
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
