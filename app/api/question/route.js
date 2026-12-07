import { route, ok, fail, body, currentStudent } from '@/lib/api';
import { insert, update } from '@/lib/store';
import { answerWithAI } from '@/lib/ai';

export const POST = route(async (req) => {
  const s = await currentStudent();
  if (!s) return fail('로그인이 필요합니다', 401);
  const { subject = '', text = '', image = null } = await body(req);
  const hasImage = typeof image === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(image);
  if (image && !hasImage) return fail('사진 형식 오류');
  if (hasImage && image.length > 3_000_000) return fail('사진이 너무 큽니다');
  if (!String(text).trim() && !hasImage) return fail('질문이나 사진을 넣어 주세요');
  let q = await insert('questions', { student_id: s.id, subject: String(subject).slice(0, 20), question: String(text).slice(0, 2000) || '(사진 질문)', status: 'pending', has_image: hasImage });
  if (hasImage) await insert('question_images', { question_id: q.id, data: image });
  const ai = await answerWithAI(q, hasImage ? image : null).catch(() => null); // 2차: AI 연결 지점
  if (ai) q = await update('questions', q.id, { answer: ai, answered_by: 'ai', status: 'answered', answered_at: new Date().toISOString() });
  return ok({ question: q });
});
