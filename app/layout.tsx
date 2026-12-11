import type { Metadata, Viewport } from 'next';
import { Unbounded, Onest, JetBrains_Mono } from 'next/font/google';
import { Header } from '@/components/ui/Header';
import { SmoothScroll } from '@/components/ui/SmoothScroll';
import './globals.css';

const unbounded = Unbounded({ subsets: ['latin', 'cyrillic'], variable: '--font-unbounded', weight: ['400', '500', '600', '700'] });
const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest' });
const jetbrains = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--font-jetbrains' });

// На Vercel домен берётся из системных переменных окружения; локально — localhost
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'FlipTap: відкрита ігрова платформа', template: '%s · FlipTap' },
  openGraph: {
    type: 'website',
    siteName: 'FlipTap',
    locale: 'uk_UA',
    title: 'FlipTap: відкрита ігрова платформа',
    description: 'Шість люків: тисни на зелений, не чіпай червоний. Відкрите залізо на Arduino.',
  },
  description: 'Шість люків на сервоприводах, RGB-підсвітка й Arduino всередині. Відкрите залізо: STEP, прошивка, схеми.',
};

export const viewport: Viewport = { themeColor: '#09090a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${unbounded.variable} ${onest.variable} ${jetbrains.variable}`}>
      <body>
        <SmoothScroll>
          <Header />
          <main>{children}</main>
        </SmoothScroll>
      </body>
    </html>
  );
}
