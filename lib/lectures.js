// 인강 강사 DB(lib/teachers.json, scripts/build-teachers.py로 생성)와 상담 기록 도우미
import TEACHERS from './teachers.json';

export { TEACHERS };
export * from './lecmeta';
const byId = Object.fromEntries(TEACHERS.map((t) => [t.id, t]));
export const teacher = (id) => byId[id] || null;

// 추천 점수: 수준 일치 3점, 고른 니즈 하나당 1점, 내신 목표면 내신 강좌 1점
export function scoreTeacher(t, { level, needs = [], naesin = false, subject = null } = {}) {
  let s = 0;
  if (level && t.levels.includes(level)) s += 3;
  for (const n of needs) if (t.needs.includes(n)) s += 1;
  if (naesin && (t.levels.includes('내신') || t.kind.includes('내신'))) s += 1;
  if (subject && t.subject === subject) s += 1;
  return s;
}

// 학생·학부모 화면용: 고른 인강에 강사 요약을 붙여서 돌려줌 (상담지 내용은 빼고)
export function lecturePicks(consult) {
  const picks = (consult && consult.picks) || [];
  return picks.map((p) => {
    const t = teacher(p.teacherId);
    if (!t) return null;
    return {
      ...p, name: t.name, site: t.site, subject: t.subject, group: t.group, photo: t.photo, id: t.id,
      strength: t.strength, levelText: t.levelText, price: t.price, url: t.url, curTitle: t.curTitle, cur: t.cur, course: t.course,
    };
  }).filter(Boolean);
}
