import { Suspense } from 'react';
export const metadata = { title: '일일 리포트 · 크쌤 윈터스쿨', robots: { index: false } };
export default function L({ children }) { return <Suspense>{children}</Suspense>; }
