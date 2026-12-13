// 인강 상담 공용 상수 (학생 화면에서도 쓰므로 강사 데이터는 넣지 않음)
export const SITES = ['EBSi', '대성마이맥', '메가스터디', '이투스'];
export const LEC_GROUPS = ['국어', '수학', '영어', '탐구', '한국사'];
export const LEVELS = ['노베', '하위', '중위', '상위', '내신'];
export const LEVEL_HINT = { 노베: '기초부터', 하위: '4~5등급', 중위: '2~3등급', 상위: '1등급', 내신: '내신 대비' };
// 모의고사 등급 → 추천 수준
export function levelOf(grade) {
  const g = Number(grade);
  if (!g) return null;
  if (g <= 1) return '상위';
  if (g <= 3) return '중위';
  if (g <= 5) return '하위';
  return '노베';
}

// 상담지 과목 칸 → 인강 과목 묶음
export const INTAKE_SUBJECTS = [
  { key: '국어', group: '국어' }, { key: '수학', group: '수학' }, { key: '영어', group: '영어' },
  { key: '통합사회', group: '탐구' }, { key: '통합과학', group: '탐구' }, { key: '한국사', group: '한국사' },
];

