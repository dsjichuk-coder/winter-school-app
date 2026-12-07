import { route, fail, currentStudent, requireAdmin } from '@/lib/api';
import { one } from '@/lib/store';

export const dynamic = 'force-dynamic';
// 질문 사진: 질문한 학생 본인 또는 관리자만
export const GET = route(async (req, { params }) => {
  const { id } = await params;
  const q = await one('questions', { eq: { id } });
  if (!q) return fail('없음', 404);
  if (!(await requireAdmin())) {
    const s = await currentStudent();
    if (!s || s.id !== q.student_id) return fail('권한 없음', 403);
  }
  const img = await one('question_images', { eq: { question_id: id } });
  if (!img) return fail('사진 없음', 404);
  const m = img.data.match(/^data:(image\/\w+);base64,(.*)$/);
  return new Response(Buffer.from(m[2], 'base64'), { headers: { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=86400' } });
});
