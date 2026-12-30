import type { Metadata } from 'next';
import '@jastip/ui/tokens.css';
import './globals.css';
import { Providers } from '@/components/Providers';
import { ThemeProvider, THEME_INIT_SCRIPT } from '@/components/ThemeProvider';

export const metadata: Metadata = {
  title: 'Jastip Storefront',
  description: 'Storefront jastip makanan viral Bandung',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-surface="storefront" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans">
        <Providers>
          <ThemeProvider>{children}</ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
