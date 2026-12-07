import './globals.css';

export const metadata = {
  title: '크쌤 윈터스쿨',
  description: '크쌤 윈터스쿨 관리',
  manifest: '/manifest.webmanifest',
};
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#f4f5f7' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
