import './globals.css';
import './mobile.css';
import './features.css';
import './motion.css';
import { Toaster } from '@/components/ui';
import { SITE_URL } from '@/lib/site';
import { Analytics } from '@vercel/analytics/next';

const DESCRIPTION = 'Practise investing in NSE, BSE and US stocks with ₹10 lakh and $10,000 of virtual money. Real charges and tax P&L, an AI trade coach and leagues with friends. Free.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Redbid — Paper Trading for Indian & US Stocks',
  description: DESCRIPTION,
  keywords: ['paper trading', 'stock market simulator India', 'virtual trading', 'NSE', 'BSE', 'US stocks', 'trading competition', 'capital gains tax', 'stock market for students'],
  applicationName: 'Redbid',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Redbid', title: 'Redbid — Practise investing like it\'s real', description: DESCRIPTION, url: '/', locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title: 'Redbid — Practise investing like it\'s real', description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport = { themeColor: '#0a0e15' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
