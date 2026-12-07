// 데모용 가짜 데이터 (Supabase 연결 전 미리보기 전용)
import crypto from 'crypto';
import { hashPin } from './auth';
import { SLOTS, todayStr } from './config';

const SUBJ = ['국어', '수학', '영어', '탐구'];
const NAMES = ['김하늘', '이도윤', '박서연', '최지호', '정예린', '강민준', '조은서', '윤시우', '장하은', '임준서'];

export function seedDemo(db) {
  const now = new Date();
  NAMES.forEach((name, i) => {
    db.students.push({
      id: crypto.randomUUID(),
      name,
      grade: ['예비고1', '고1', '고2', '고3'][i % 4],
      school: '데모고',
      seat: i + 1,
      pin_hash: hashPin('1234'),
      parent_name: name.slice(0, 1) + 'OO 어머니',
      parent_phone: '010-0000-00' + String(i).padStart(2, '0'),
      report_token: 'demo' + (i + 1),
      daily_goal_hours: 5,
      memo: '',
      active: true,
      created_at: now.toISOString(),
    });
  });
  db.students.forEach((st, i) => {
    if (i > 0) { st.character = ['cat', 'rabbit', 'fox', 'penguin', 'owl', 'frog', 'chick', 'bear', 'cat'][i - 1]; st.display_name = st.name; st.goal = '두 달 동안 하루도 빠지지 않고 끝까지 간다'; st.goals = { 수학: '수1·수2 개념 2회독', 영어: '모의고사 1등급 유지', 국어: '문학 기출 3회독' }; }
    [['수학', '쎈 수학1', 1200, '문제'], ['영어', '수능특강 영어', 30, '강'], ['국어', '현대시 기출 분석', 20, '회'], ['탐구', '생명과학1 개념', 24, '강']].forEach(([subject, title, total, unit], k) => {
      db.curriculum.push({ id: crypto.randomUUID(), student_id: st.id, subject, title, total, unit, sort: k, active: true, created_at: now.toISOString() });
    });
  });
  const t0 = new Date(now.getTime() - 20 * 86400000);
  db.settings.push({ id: crypto.randomUUID(), key: 'period', value: JSON.stringify({ start: todayStr(t0), end: todayStr(new Date(t0.getTime() + 54 * 86400000)) }) });
  // 지난 날짜 기록 (이번 달 누적 바가 보이도록)
  const today = todayStr(now);
  db.students.forEach((st, i) => {
    for (let back = 1; back <= 12; back++) {
      const d = new Date(now.getTime() - back * 86400000);
      const date = todayStr(d);
      if (date.slice(0, 7) !== today.slice(0, 7)) continue;
      if ((back + i) % 6 === 0) continue; // 결석 섞기
      db.attendance.push({ id: crypto.randomUUID(), student_id: st.id, date, coach_note: back === 1 ? '수학 오답 정리 좋았어. 영어 듣기는 내일 첫 칸에 꼭!' : null, check_in: new Date(`${date}T08:0${i % 10}:00+09:00`).toISOString(), check_out: new Date(`${date}T16:05:00+09:00`).toISOString() });
      SLOTS.filter((s) => s.type !== 'self' || (i + back) % 3 === 0).forEach((sl) => {
        const sec = 1800 + ((i * 7 + back * 13 + sl.no * 5) % 20) * 60;
        const cur = db.curriculum.filter((c) => c.student_id === st.id && c.subject === SUBJ[sl.no % 4]);
        db.plans.push({ id: crypto.randomUUID(), student_id: st.id, date, slot: sl.no, subject: SUBJ[sl.no % 4], material: cur[0]?.title || '', range_text: '', curriculum_id: cur[0]?.id || null, amount: cur[0] ? 2 : null });
        db.sessions.push({
          id: crypto.randomUUID(), student_id: st.id, date, slot: sl.no,
          started_at: new Date(`${date}T${sl.start}:00+09:00`).toISOString(), ended_at: new Date(new Date(`${date}T${sl.start}:00+09:00`).getTime() + sec * 1000).toISOString(),
          seconds: sec, completion: [60, 80, 100, 80, 40][(i + sl.no + back) % 5], is_self: sl.type === 'self',
        });
      });
    }
  });
}
