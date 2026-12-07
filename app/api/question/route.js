import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { insert, update } from '@/lib/store';
import { answerWithAI } from '@/lib/ai';

export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { subject = '', text = '' } = await body(req);
  if (!String(text).trim()) return fail('질문을 입력해 주세요');
  let q = await insert('questions', { student_id: s.id, subject: String(subject).slice(0, 20), question: String(text).slice(0, 2000), status: 'pending' });
  const ai = await answerWithAI(q).catch(() => null); // 2차: AI 연결 지점
  if (ai) q = await update('questions', q.id, { answer: ai, answered_by: 'ai', status: 'answered', answered_at: new Date().toISOString() });
  return ok({ question: q });
});
