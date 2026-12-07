'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import { shrinkImage } from '@/lib/image';
import { SUBJECTS, hm } from '@/lib/config';

export default function QuestionModal({ questions, onClose, onSent }) {
  const [subject, setSubject] = useState('영어');
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { setImage(await shrinkImage(f)); } catch (x) { setMsg(x.message); }
  }
  async function send() {
    setSending(true);
    try {
      await api('/api/question', { subject, text, image });
      setText(''); setImage(null);
      setMsg('질문이 등록됐어요. 크쌤이 확인 후 답해 줍니다.');
      onSent();
    } catch (e) { setMsg(e.message); }
    setSending(false);
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2>질문하기</h2><button className="small ghost" onClick={onClose}>닫기</button></div>
        <p className="muted" style={{ fontSize: 13 }}>수능 기출 AI 답변은 준비 중입니다. 지금은 크쌤이 직접 답해 줍니다.</p>
        <div className="row" style={{ marginBottom: 8 }}>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ width: 140 }}>
            {SUBJECTS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <textarea rows={3} placeholder="예: 이 문제 빈칸 정답이 왜 ③인가요? (사진만 보내도 돼요)" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row" style={{ marginTop: 8 }}>
          <label className="ghost" style={{ flex: 1, textAlign: 'center', padding: 12, border: '1px solid var(--line)', borderRadius: 12, cursor: 'pointer' }}>
            문제 사진 찍기
            <input type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: 'none' }} />
          </label>
          <label className="ghost" style={{ flex: 1, textAlign: 'center', padding: 12, border: '1px solid var(--line)', borderRadius: 12, cursor: 'pointer' }}>
            앨범에서 고르기
            <input type="file" accept="image/*" onChange={pick} style={{ display: 'none' }} />
          </label>
        </div>
        {image && (
          <div style={{ position: 'relative', marginTop: 8 }}>
            <img src={image} alt="첨부 사진" style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 12, background: '#f4f6fb' }} />
            <button className="small" style={{ position: 'absolute', top: 6, right: 6 }} onClick={() => setImage(null)}>사진 빼기</button>
          </div>
        )}
        <button className="primary" style={{ width: '100%', marginTop: 8 }} disabled={sending} onClick={send}>{sending ? '보내는 중…' : '보내기'}</button>
        {msg && <div style={{ marginTop: 8 }}>{msg}</div>}
        <div style={{ marginTop: 18 }}>
          {questions.map((q) => (
            <div key={q.id} className="card" style={{ marginBottom: 8, background: '#f7f8fb' }}>
              <div className="muted" style={{ fontSize: 12 }}>{q.subject} · {hm(q.created_at)}</div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{q.question}</div>
              {q.has_image && <a href={`/api/qimg/${q.id}`} target="_blank" rel="noreferrer"><img src={`/api/qimg/${q.id}`} alt="질문 사진" style={{ maxWidth: '100%', maxHeight: 180, marginTop: 6, borderRadius: 8 }} /></a>}
              {q.answer
                ? <div style={{ marginTop: 8, whiteSpace: 'pre-wrap', color: 'var(--blue)' }}>{q.answered_by === 'ai' ? 'AI' : '크쌤'}: {q.answer}</div>
                : <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>답변 대기 중</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
