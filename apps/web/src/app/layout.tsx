import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '../lib/Providers';

export const metadata: Metadata = {
  title: 'StockSense AI - Indian Stock Market Research Platform',
  description: 'AI-powered stock market research platform for Indian stocks (NSE/BSE). Level 1 implementation.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-navy-950 text-gray-100 min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
