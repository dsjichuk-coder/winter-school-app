import './globals.css';

export const metadata = {
  title: '크쌤 윈터스쿨',
  description: '크쌤 윈터스쿨 관리',
  manifest: '/manifest.webmanifest',
};
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#1f2a44' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
