// 하루 시간표와 운영 규칙. 바꾸고 싶으면 여기만 고치면 됩니다.
export const ACADEMY_NAME = '크쌤 윈터스쿨';

// type: core(자습) | lecture(특강/개인) | self(자율 연장, 16시 이후)
export const SLOTS = [
  { no: 1, start: '08:00', end: '08:50', type: 'core', label: '자습 1' },
  { no: 2, start: '09:00', end: '09:50', type: 'core', label: '자습 2' },
  { no: 3, start: '10:00', end: '10:50', type: 'core', label: '자습 3' },
  { no: 4, start: '12:00', end: '12:50', type: 'lecture', label: '특강·개인 1' },
  { no: 5, start: '13:00', end: '13:50', type: 'lecture', label: '특강·개인 2' },
  { no: 6, start: '14:00', end: '14:50', type: 'lecture', label: '특강·개인 3' },
  { no: 7, start: '15:00', end: '15:50', type: 'lecture', label: '특강·개인 4' },
  { no: 8, start: '16:00', end: '16:50', type: 'self', label: '자율 1' },
  { no: 9, start: '17:00', end: '17:50', type: 'self', label: '자율 2' },
  { no: 10, start: '18:00', end: '18:50', type: 'self', label: '자율 3' },
  { no: 11, start: '19:00', end: '19:50', type: 'self', label: '자율 4' },
];

export const SELF_FROM_HOUR = 16; // 이 시각 이후 시작한 순공은 '자율'로 따로 표시
export const MONTH_GOALS = [50, 100]; // 월 보상 기준(시간)
export const DAILY_GOAL_HOURS = 5; // 당일 바 기준선 (08~16시 7칸 x 50분 = 약 5시간 50분)
export const MAX_SESSION_MIN = 60; // 한 번 켠 타이머 인정 상한 (50분 + 10분). 끄는 걸 잊어도 60분까지만
export const SUBJECTS = ['국어', '수학', '영어', '탐구', '한국사', '제2외국어', '기타'];
// 윈터스쿨 기간 기본값 (관리자 화면에서 바꾸면 settings 테이블 값이 우선)
export const PERIOD_DEFAULT = { start: '2027-01-04', end: '2027-02-27' };
export const COMPLETION_STEPS = [0, 20, 40, 60, 80, 100];

// 과목 색: 칩, 시간표, 타이머, 캘린더, 리포트에 똑같이 씁니다.
export const SUBJECT_COLORS = {
  국어: '#12a27b', 수학: '#f0703a', 영어: '#3866f2', 탐구: '#9056e8',
  한국사: '#d9475f', 제2외국어: '#0f9fb5', 기타: '#64748b',
  특강: '#c98a00', 수업: '#4b5d82', // 크쌤이 출석으로 인정하는 시간(학생은 고르지 않음)
};
export const subjectColor = (s) => SUBJECT_COLORS[s] || '#b7bfcc';
export const SUBJECT_EMOJI = { 국어: '📖', 수학: '📐', 영어: '🔤', 탐구: '🔬', 한국사: '🏛️', 제2외국어: '🌏', 기타: '✏️', 특강: '🎤', 수업: '🧑‍🏫' };
export const subj = (s) => (s ? `${SUBJECT_EMOJI[s] || '📚'} ${s}` : '');
export const UNITS = ['강', '쪽', '회', '문제', '단원', '지문'];
// 학생 캐릭터 (첫 입장 때 고름)
export const CHARACTERS = [
  { id: 'bear', name: '곰' }, { id: 'cat', name: '고양이' }, { id: 'rabbit', name: '토끼' }, { id: 'fox', name: '여우' },
  { id: 'penguin', name: '펭귄' }, { id: 'owl', name: '부엉이' }, { id: 'frog', name: '개구리' }, { id: 'chick', name: '병아리' },
];

// ---- 한국 시간 도우미 ----
const KST = 9 * 3600 * 1000;
// 데모 모드 테스트용 시계 이동(실서버에선 항상 0)
export const nowMs = () => Date.now() + (globalThis.__clockOffset || 0);
export function slotEndMs(date, slotNo) {
  const sl = SLOTS.find((x) => x.no === slotNo);
  return sl ? new Date(`${date}T${sl.end}:00+09:00`).getTime() : Infinity;
}
export function kst(d = new Date(nowMs())) {
  return new Date(new Date(d).getTime() + KST);
}
export function todayStr(d = new Date(nowMs())) {
  return kst(d).toISOString().slice(0, 10);
}
export function monthStr(d = new Date(nowMs())) {
  return todayStr(d).slice(0, 7);
}
export function hm(ts) {
  if (!ts) return '';
  return kst(ts).toISOString().slice(11, 16);
}
export function kstHour(ts = new Date(nowMs())) {
  return kst(ts).getUTCHours();
}
export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${ym}-01`, `${ym}-${String(last).padStart(2, '0')}`];
}
export function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h && m) return `${h}시간 ${m}분`;
  if (h) return `${h}시간`;
  return `${m}분`;
}
export function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600);
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return h ? `${h}:${m}:${s}` : `${m}:${s}`;
}
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export function fmtDate(ds) {
  const d = new Date(ds + 'T00:00:00Z');
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${DOW[d.getUTCDay()]})`;
}
// 이름이 TEST로 시작하는 학생은 테스트 계정: 반 평균·월간 보상·카톡 발송에서 빠짐
export const isTestStudent = (s) => /^test/i.test(String(s?.name || '').trim());
export const EARLY_MIN = 5; // 칸 시작 몇 분 전부터 켤 수 있는지 (시간은 칸 시작부터 쌓임)
export function startableSlot(now = new Date(nowMs())) {
  const cur = currentSlot(now);
  if (cur) return cur;
  const t = kst(new Date(now.getTime() + EARLY_MIN * 60e3)).toISOString().slice(11, 16);
  return SLOTS.find((s) => t >= s.start && t < s.end) || null;
}
export function currentSlot(now = new Date(nowMs())) {
  const t = kst(now).toISOString().slice(11, 16);
  return SLOTS.find((s) => t >= s.start && t < s.end) || null;
}
