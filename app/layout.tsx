// The frame around every page: fonts, the top navigation and the footer.
import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { NavBar } from '@/components/NavBar';
import { getCurrentUser } from '@/lib/auth';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ variable: '--font-jakarta', subsets: ['latin'], display: 'swap' });
const mono = JetBrains_Mono({ variable: '--font-mono-face', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'AI Interview Coach', template: '%s · AI Interview Coach' },
  description: 'Practise realistic tech interviews and MCQ screening tests, with honest, rubric-based scores.',
};

export const viewport: Viewport = { themeColor: '#101010', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const user = await getCurrentUser().catch(() => null);
  return (
    <html lang="en" className={`${jakarta.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla adds cz-shortcut-listen) put
          attributes on <body> before React loads. This only ignores <body>'s own attributes, not its children. */}
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-primary">
          Skip to content
        </a>
        <NavBar user={user ? { name: user.name, plan: user.plan, role: user.role } : null} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
