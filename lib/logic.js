import { lecturePicks } from './lectures';
import { list, one, insert, update } from './store';
import {
  PERIOD_DEFAULT, SLOTS, SELF_FROM_HOUR, MAX_SESSION_MIN, todayStr, monthStr, monthRange, kstHour, nowMs, slotEndMs, currentSlot, startableSlot, isTestStudent,
} from './config';

export function publicStudent(s) {
  if (!s) return null;
  const { pin_hash, consult, ...rest } = s;
  return { ...rest, lectures: lecturePicks(consult) }; // 상담지 내용은 관리자만, 고른 인강만 학생·학부모에게
}

// 켜진 타이머는 그 칸이 끝나는 시각까지만 인정 (칸 끝 = 자동 종료)
export function sessionEndCap(s) { return Math.min(slotEndMs(s.date, s.slot), new Date(s.started_at).getTime() + MAX_SESSION_MIN * 60e3); }
export function sessionSeconds(s, now = nowMs()) {
  if (s.ended_at) return s.seconds || 0;
  const sec = (Math.min(now, sessionEndCap(s)) - new Date(s.started_at).getTime()) / 1000;
  return Math.max(0, sec);
}
// 칸 시간이 지난 타이머는 칸 끝 시각으로 자동 종료
export async function closeExpired(studentId) {
  const running = await list('sessions', { eq: { student_id: studentId }, isNull: { ended_at: true } });
  const now = nowMs();
  for (const s of running) {
    const cap = sessionEndCap(s);
    if (now >= cap) await update('sessions', s.id, { ended_at: new Date(cap).toISOString(), seconds: Math.round(sessionSeconds(s, cap)) });
  }
}

export function summarize(sessions, now = nowMs()) {
  // 완성도는 '그 칸 계획을 어디까지 했나'라서, 한 칸을 끊어 여러 번 했으면 마지막으로 고른 값이 그 칸의 완성도입니다.
  let total = 0, self = 0, weighted = 0, rated = 0;
  const bySlot = new Map();
  for (const s of sessions) {
    const sec = sessionSeconds(s, now);
    total += sec;
    if (s.is_self) self += sec;
    const k = `${s.date}|${s.slot}`;
    const g = bySlot.get(k) || { sec: 0, last: null };
    g.sec += sec;
    if (s.completion != null && (!g.last || s.started_at >= g.last.started_at)) g.last = s;
    bySlot.set(k, g);
  }
  for (const g of bySlot.values()) if (g.last) { weighted += g.last.completion * g.sec; rated += g.sec; }
  return {
    total: Math.round(total),
    self: Math.round(self),
    core: Math.round(total - self),
    avgCompletion: rated ? Math.round(weighted / rated) : null,
    count: sessions.length,
  };
}

// 등원 처리(그날 처음이면 출결 생성 + 학부모 알림 대기열)
export async function checkIn(student) {
  const date = todayStr();
  let att = await one('attendance', { eq: { student_id: student.id, date } });
  if (!att) {
    att = await insert('attendance', { student_id: student.id, date, check_in: new Date(nowMs()).toISOString() });
    await insert('notices', { student_id: student.id, date, kind: 'checkin' });
  } else if (att.check_out) {
    // 하원 후 다시 온 경우: 재등원 처리 (하원 때 다시 리포트 대기열 생성)
    att = await update('attendance', att.id, { check_out: null });
  }
  return att;
}

// at: 학생이 실제로 '끝'을 누른 시각(인터넷이 끊겼다가 나중에 저장되는 경우). 시작~지금 사이로만 인정
export async function stopRunning(studentId, completion = null, at = null) {
  const running = await list('sessions', { eq: { student_id: studentId }, isNull: { ended_at: true } });
  const now = nowMs();
  const out = [];
  for (const s of running) {
    const st = new Date(s.started_at).getTime();
    const end = Math.min(sessionEndCap(s), at && Number.isFinite(Number(at)) ? Math.max(st, Math.min(now, Number(at))) : now);
    out.push(await update('sessions', s.id, {
      ended_at: new Date(end).toISOString(),
      seconds: Math.round(sessionSeconds(s, end)),
      completion,
    }));
  }
  return out;
}

// 시작은 지금 시각의 칸으로만. 쉬는 시간·점심에는 시작할 수 없음
export async function startTimer(studentId) {
  const now = new Date(nowMs());
  const cur = startableSlot(now);
  if (!cur) { const e = new Error('지금은 쉬는 시간이에요. 칸 시작 5분 전부터 켤 수 있어요.'); e.status = 400; throw e; }
  const date = todayStr(now);
  const inSlot = await list('sessions', { eq: { student_id: studentId, date, slot: cur.no } });
  if (inSlot.some(isCredit)) { const e = new Error('이 칸은 특강·수업 출석으로 이미 인정됐어요.'); e.status = 400; throw e; }
  const slotStart = new Date(`${date}T${cur.start}:00+09:00`);
  // 두 번 눌러도 같은 칸 타이머가 이미 켜져 있으면 그대로 (빈 기록이 생기지 않게)
  await closeExpired(studentId);
  const on = await list('sessions', { eq: { student_id: studentId }, isNull: { ended_at: true } });
  const same = on.find((x) => x.slot === cur.no && x.date === todayStr(now));
  if (same) return same;
  await stopRunning(studentId, null);
  return insert('sessions', {
    student_id: studentId,
    date: todayStr(now),
    slot: cur.no,
    started_at: (now < slotStart ? slotStart : now).toISOString(), // 미리 켜면 칸 시작부터 쌓임
    is_self: kstHour(now < slotStart ? slotStart : now) >= SELF_FROM_HOUR,
  });
}

// 크쌤이 인정한 특강·정규 수업 시간: 1시간 단위 기록(3600초)으로 남김. 학생 타이머와 겹치면 학생 것은 빠짐
export const isCredit = (s) => !!s.ended_at && s.seconds === 3600 && s.completion === 100 && s.started_at.slice(14, 19) === '00:00';
export async function creditClass(studentId, date, fromHour, toHour, kind) {
  const subject = kind === '수업' ? '수업' : '특강';
  const [sessions, plans] = await Promise.all([
    list('sessions', { eq: { student_id: studentId, date } }),
    list('plans', { eq: { student_id: studentId, date } }),
  ]);
  let added = 0;
  for (let h = Number(fromHour); h < Number(toHour); h++) {
    const hh = String(h).padStart(2, '0');
    const sl = SLOTS.find((x) => x.start === `${hh}:00`);
    if (!sl) continue;
    const mine = sessions.filter((x) => x.slot === sl.no);
    if (mine.some(isCredit)) continue;
    for (const x of mine) await update('sessions', x.id, { slot: 0, seconds: 0, ended_at: x.started_at, completion: null });
    const st = new Date(`${date}T${hh}:00:00+09:00`);
    await insert('sessions', { student_id: studentId, date, slot: sl.no, started_at: st.toISOString(), ended_at: new Date(st.getTime() + 3600e3).toISOString(), seconds: 3600, completion: 100, is_self: h >= SELF_FROM_HOUR });
    const row = { subject, material: subject === '특강' ? '영어 특강' : '정규 수업', range_text: '크쌤 출석 인정', curriculum_id: null, amount: null };
    const p = plans.find((x) => x.slot === sl.no);
    if (p) await update('plans', p.id, row); else await insert('plans', { student_id: studentId, date, slot: sl.no, ...row });
    added++;
  }
  return added;
}

export async function checkOut(studentId) {
  const date = todayStr();
  await stopRunning(studentId, null);
  const att = await one('attendance', { eq: { student_id: studentId, date } });
  if (att && !att.check_out) {
    await update('attendance', att.id, { check_out: new Date(nowMs()).toISOString() });
    await insert('notices', { student_id: studentId, date, kind: 'report' });
  }
}

// 반 평균(익명): 그날 등원한 학생들의 평균 순공
export async function classAverage(date) {
  const [all, students] = await Promise.all([list('attendance', { eq: { date } }), list('students', {})]);
  const test = new Set(students.filter(isTestStudent).map((s) => s.id));
  const atts = all.filter((a) => !test.has(a.student_id));
  if (!atts.length) return null;
  const sessions = await list('sessions', { eq: { date } });
  const ids = new Set(atts.map((a) => a.student_id));
  const total = sessions.filter((s) => ids.has(s.student_id)).reduce((a, s) => a + sessionSeconds(s), 0);
  return Math.round(total / ids.size);
}

export async function monthTotals(studentId, ym = monthStr(), pre = null) {
  const [from, to] = monthRange(ym);
  const sessions = pre ? pre.sessions.filter((s) => s.student_id === studentId)
    : await list('sessions', { eq: { student_id: studentId }, gte: { date: from }, lte: { date: to } });
  const atts = pre ? pre.atts.filter((a) => a.student_id === studentId)
    : await list('attendance', { eq: { student_id: studentId }, gte: { date: from }, lte: { date: to } });
  return { ...summarize(sessions), days: atts.length };
}

// 관리자 화면용: 한 달치를 한 번에 읽어서 학생별로 나눔 (조회 횟수 절약)
export async function loadMonth(ym) {
  const [from, to] = monthRange(ym);
  const [sessions, atts, plans] = await Promise.all([
    list('sessions', { gte: { date: from }, lte: { date: to } }),
    list('attendance', { gte: { date: from }, lte: { date: to } }),
    list('plans', { gte: { date: from }, lte: { date: to } }),
  ]);
  return { sessions, atts, plans };
}

export async function dayDetail(student, date = todayStr(), pre = null) {
  const mine = (r) => r.student_id === student.id && r.date === date;
  const [att, plans, sessions] = pre
    ? [pre.atts.find(mine) || null, pre.plans.filter(mine), pre.sessions.filter((x) => mine(x) && x.slot > 0).sort((a, b) => (a.started_at > b.started_at ? 1 : -1))]
    : await Promise.all([
      one('attendance', { eq: { student_id: student.id, date } }),
      list('plans', { eq: { student_id: student.id, date } }),
      list('sessions', { eq: { student_id: student.id, date }, order: ['started_at', 'asc'] }).then((r) => r.filter((x) => x.slot > 0)),
    ]);
  const slots = SLOTS.map((sl) => {
    const p = plans.find((x) => x.slot === sl.no) || null;
    const ss = sessions.filter((x) => x.slot === sl.no);
    return { ...sl, plan: p, sessions: ss, summary: summarize(ss) };
  });
  return {
    date,
    attendance: att,
    slots,
    running: sessions.find((s) => !s.ended_at) || null,
    today: summarize(sessions),
  };
}

export async function fullReport(student, date = todayStr()) {
  const day = await dayDetail(student, date);
  const [classAvg, month, progress, period] = await Promise.all([
    classAverage(date), monthTotals(student.id, date.slice(0, 7)), curriculumProgress(student.id, date.slice(0, 7)), getPeriod(),
  ]);
  return { student: publicStudent(student), ...day, classAvg, month, curriculum: progress.items, curriculumPct: progress.totalPct, period };
}

// 20시 이후 정리: 켜진 타이머 끄고, 하원 안 찍은 학생 하원 처리 + 리포트 대기열
export async function closeDay(date = todayStr()) {
  const atts = await list('attendance', { eq: { date } });
  let closed = 0;
  for (const a of atts) {
    if (!a.check_out) { await checkOut(a.student_id); closed++; }
  }
  const running = await list('sessions', { isNull: { ended_at: true } });
  for (const s of running) await stopRunning(s.student_id, null);
  // 마감 뒤(밤)에 다시 들어와 하원을 안 찍은 지난 날짜도 20시로 하원 처리 (리포트는 이미 나갔으므로 다시 만들지 않음)
  const open = await list('attendance', { isNull: { check_out: true } });
  for (const a of open) {
    if (a.date >= date) continue;
    await update('attendance', a.id, { check_out: new Date(`${a.date}T20:00:00+09:00`).toISOString() });
    closed++;
  }
  return { closed };
}

// ---- 두 달 계획(교재·강의) 진척도 ----
// 하루 계획 칸에 교재와 분량을 적으면, 그 칸 완성도만큼 진척으로 반영합니다.
export function planDone(plan, sessions) {
  if (!plan.curriculum_id || !plan.amount) return null;
  const ss = sessions.filter((s) => s.date === plan.date && s.slot === plan.slot);
  const c = summarize(ss).avgCompletion;
  return c == null ? null : (Number(plan.amount) * c) / 100;
}

export async function curriculumProgress(studentId, ym = monthStr(), pre = null) {
  const [items, plans, sessions] = pre || await Promise.all([
    list('curriculum', { eq: { student_id: studentId, active: true }, order: ['sort', 'asc'] }),
    list('plans', { eq: { student_id: studentId } }),
    list('sessions', { eq: { student_id: studentId } }),
  ]);
  const out = items.map((it) => {
    const mine = plans.filter((p) => p.curriculum_id === it.id && p.amount);
    let done = 0, doneMonth = 0, planned = 0;
    for (const p of mine) {
      planned += Number(p.amount);
      const d = planDone(p, sessions) || 0;
      done += d;
      if (p.date.startsWith(ym)) doneMonth += d;
    }
    const total = Number(it.total) || 1;
    return { ...it, done: Math.round(done * 10) / 10, doneMonth: Math.round(doneMonth * 10) / 10, planned, pct: Math.min(100, Math.round((done / total) * 100)) };
  });
  const totalPct = out.length ? Math.round(out.reduce((a, x) => a + Math.min(1, x.done / (Number(x.total) || 1)), 0) / out.length * 100) : null;
  return { items: out, totalPct };
}

// 월간 캘린더: 날짜별 순공·과목별 시간·목표·느낀 점
export async function monthView(student, ym = monthStr()) {
  const [from, to] = monthRange(ym);
  const [atts, plans, sessions, items] = await Promise.all([
    list('attendance', { eq: { student_id: student.id }, gte: { date: from }, lte: { date: to } }),
    list('plans', { eq: { student_id: student.id } }),
    list('sessions', { eq: { student_id: student.id } }),
    list('curriculum', { eq: { student_id: student.id, active: true }, order: ['sort', 'asc'] }),
  ]);
  const ms = sessions.filter((s) => s.slot > 0 && s.date >= from && s.date <= to);
  const days = {};
  for (const s of ms) {
    const d = (days[s.date] ||= { date: s.date, total: 0, self: 0, bySubject: {} });
    const sec = sessionSeconds(s);
    d.total += sec;
    if (s.is_self) d.self += sec;
    const subj = plans.find((p) => p.date === s.date && p.slot === s.slot)?.subject || '기타';
    d.bySubject[subj] = (d.bySubject[subj] || 0) + sec;
  }
  for (const a of atts) {
    const d = (days[a.date] ||= { date: a.date, total: 0, self: 0, bySubject: {} });
    d.attended = true; d.day_goal = a.day_goal || ''; d.reflection = a.reflection || '';
  }
  const progress = await curriculumProgress(student.id, ym, [items, plans, sessions]);
  // 지금까지 누적: 처음 기록한 날부터 오늘까지 전체
  const all = sessions.filter((s) => s.slot > 0);
  const cum = { total: 0, bySubject: {}, dates: new Set(), first: null };
  for (const s of all) {
    const sec = sessionSeconds(s);
    cum.total += sec;
    const k = plans.find((p) => p.date === s.date && p.slot === s.slot)?.subject || '기타';
    cum.bySubject[k] = (cum.bySubject[k] || 0) + sec;
    if (sec > 0) cum.dates.add(s.date);
    if (!cum.first || s.date < cum.first) cum.first = s.date;
  }
  const cumulative = { total: Math.round(cum.total), days: cum.dates.size, first: cum.first, avg: cum.dates.size ? Math.round(cum.total / cum.dates.size) : 0,
    bySubject: Object.entries(cum.bySubject).map(([k, v]) => [k, Math.round(v)]).sort((a, b) => b[1] - a[1]) };
  return { ym, days: Object.values(days), month: { ...summarize(ms), days: atts.length }, cumulative, ...progress };
}

// ---- 윈터스쿨 기간과 페이스 ----
export async function getPeriod() {
  const rows = await list('settings', { eq: { key: 'period' } });
  let p = PERIOD_DEFAULT;
  try { if (rows[0]?.value) p = { ...p, ...JSON.parse(rows[0].value) }; } catch {}
  const day = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const t = todayStr();
  const total = (day(p.end) - day(p.start)) / 864e5 + 1;
  const passed = Math.min(total, Math.max(0, (day(t) - day(p.start)) / 864e5 + 1));
  return { ...p, days: total, passed, expectedPct: Math.round((passed / total) * 100), started: t >= p.start };
}
export async function setPeriod(start, end) {
  const value = JSON.stringify({ start, end });
  const ex = await one('settings', { eq: { key: 'period' } });
  return ex ? update('settings', ex.id, { value }) : insert('settings', { key: 'period', value });
}
// 크쌤 한 줄: 오늘 것, 없으면 최근 것
export async function latestNote(studentId) {
  const rows = await list('attendance', { eq: { student_id: studentId }, isNull: { coach_note: false }, order: ['date', 'desc'], limit: 1 });
  return rows[0] ? { date: rows[0].date, text: rows[0].coach_note } : null;
}
