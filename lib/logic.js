import { list, one, insert, update } from './store';
import {
  SLOTS, SELF_FROM_HOUR, MAX_SESSION_MIN, todayStr, monthStr, monthRange, kstHour,
} from './config';

export function publicStudent(s) {
  if (!s) return null;
  const { pin_hash, ...rest } = s;
  return rest;
}

export function sessionSeconds(s, now = Date.now()) {
  if (s.ended_at) return s.seconds || 0;
  const sec = (now - new Date(s.started_at).getTime()) / 1000;
  return Math.min(sec, MAX_SESSION_MIN * 60);
}

export function summarize(sessions, now = Date.now()) {
  let total = 0, self = 0, weighted = 0, rated = 0;
  for (const s of sessions) {
    const sec = sessionSeconds(s, now);
    total += sec;
    if (s.is_self) self += sec;
    if (s.completion != null) { weighted += s.completion * sec; rated += sec; }
  }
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
    att = await insert('attendance', { student_id: student.id, date, check_in: new Date().toISOString() });
    await insert('notices', { student_id: student.id, date, kind: 'checkin' });
  } else if (att.check_out) {
    // 하원 후 다시 온 경우: 재등원 처리 (하원 때 다시 리포트 대기열 생성)
    att = await update('attendance', att.id, { check_out: null });
  }
  return att;
}

export async function stopRunning(studentId, completion = null) {
  const running = await list('sessions', { eq: { student_id: studentId }, isNull: { ended_at: true } });
  const now = Date.now();
  const out = [];
  for (const s of running) {
    out.push(await update('sessions', s.id, {
      ended_at: new Date(now).toISOString(),
      seconds: Math.round(sessionSeconds(s, now)),
      completion,
    }));
  }
  return out;
}

export async function startTimer(studentId, slot) {
  await stopRunning(studentId, null);
  const now = new Date();
  return insert('sessions', {
    student_id: studentId,
    date: todayStr(now),
    slot,
    started_at: now.toISOString(),
    is_self: kstHour(now) >= SELF_FROM_HOUR,
  });
}

export async function checkOut(studentId) {
  const date = todayStr();
  await stopRunning(studentId, null);
  const att = await one('attendance', { eq: { student_id: studentId, date } });
  if (att && !att.check_out) {
    await update('attendance', att.id, { check_out: new Date().toISOString() });
    await insert('notices', { student_id: studentId, date, kind: 'report' });
  }
}

// 반 평균(익명): 그날 등원한 학생들의 평균 순공
export async function classAverage(date) {
  const atts = await list('attendance', { eq: { date } });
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
    ? [pre.atts.find(mine) || null, pre.plans.filter(mine), pre.sessions.filter(mine).sort((a, b) => (a.started_at > b.started_at ? 1 : -1))]
    : await Promise.all([
      one('attendance', { eq: { student_id: student.id, date } }),
      list('plans', { eq: { student_id: student.id, date } }),
      list('sessions', { eq: { student_id: student.id, date }, order: ['started_at', 'asc'] }),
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
  const [classAvg, month] = await Promise.all([classAverage(date), monthTotals(student.id, date.slice(0, 7))]);
  return { student: publicStudent(student), ...day, classAvg, month };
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
  return { closed };
}
