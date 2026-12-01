import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LibTrack — Campus Library',
  description: 'Campus library book borrowing and member management system',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
