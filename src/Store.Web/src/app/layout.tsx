import type { Metadata } from 'next';
import '@/styles/globals.css';
import { StoreProviders } from '@/context/StoreProviders';
import { StorefrontShell } from '@/components/StorefrontShell';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'AURELIA — Flagship Technology & Quiet Luxury',
    template: '%s | AURELIA',
  },
  description:
    'Discover reference wireless acoustics, grade-5 titanium horology, full-frame optics, and architectural workspace instruments.',
  openGraph: {
    type: 'website',
    siteName: 'AURELIA',
    title: 'AURELIA — Flagship Technology & Quiet Luxury',
    description:
      'Reference wireless acoustics, grade-5 titanium horology, full-frame optics, and architectural workspace instruments.',
    images: ['/images/catalog/hero-desk.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <StoreProviders>
          <StorefrontShell>{children}</StorefrontShell>
        </StoreProviders>
      </body>
    </html>
  );
}
