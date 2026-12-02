import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Clozer',
  description: 'A self-hosted wardrobe for your household.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
