import type { Metadata, Viewport } from 'next';
import { Unbounded, Onest, JetBrains_Mono } from 'next/font/google';
import { Header } from '@/components/ui/Header';
import { SmoothScroll } from '@/components/ui/SmoothScroll';
import { WarmGlow } from '@/components/ui/WarmGlow';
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
  title: { default: 'FlipTap — открытая игровая платформа', template: '%s · FlipTap' },
  openGraph: {
    type: 'website',
    siteName: 'FlipTap',
    locale: 'ru_RU',
    title: 'FlipTap — открытая игровая платформа',
    description: 'Шесть люков, зелёный — жми, красный — не жми. Открытое железо на Arduino.',
  },
  description: 'Шесть люков на сервоприводах, RGB-подсветка и Arduino внутри. Открытое железо: STEP, прошивка, схемы.',
};

export const viewport: Viewport = { themeColor: '#09090a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${unbounded.variable} ${onest.variable} ${jetbrains.variable}`}>
      <body>
        <WarmGlow />
        <SmoothScroll>
          <Header />
          <main>{children}</main>
        </SmoothScroll>
      </body>
    </html>
  );
}
