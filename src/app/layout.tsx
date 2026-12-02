import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif';
import '@fontsource/instrument-serif/400-italic.css';
import type { Metadata, Viewport } from 'next';
import { InlineScript } from '@/components/InlineScript';
import { MotionProvider } from '@/components/MotionProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Clozer',
  description: 'A self-hosted wardrobe for your household.',
  appleWebApp: { capable: true, statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f2f3f1',
};

// Light unless this device chose dark (lib/theme.ts); set before first paint.
const themeScript = `try{if(localStorage.getItem('closet-theme')==='dark'){document.documentElement.dataset.theme='dark';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#111312')}}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <InlineScript html={themeScript} />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
