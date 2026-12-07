'use client';
// Top navigation. Shows different links when logged in. Collapses into a menu on phones.
import { LogOut, Menu, Mic, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

type Props = { user: { name: string; plan: 'free' | 'pro'; role: 'user' | 'admin' } | null };

const APP_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/interviews/new', label: 'Interview' },
  { href: '/mcq/new', label: 'MCQ test' },
  { href: '/resume', label: 'Resume' },
  { href: '/profile', label: 'Profile' },
];
const PUBLIC_LINKS = [
  { href: '/about', label: 'How scoring works' },
  { href: '/pricing', label: 'Pricing' },
];

export function NavBar({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const links = user ? APP_LINKS : PUBLIC_LINKS;

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const linkClass = (href: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      pathname === href || pathname.startsWith(href + '/') ? 'bg-surface-alt text-primary' : 'text-muted hover:text-fg'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line-soft bg-bg/90 backdrop-blur">
      <nav className="container-page flex h-16 items-center justify-between gap-4" aria-label="Main">
        <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2 font-bold" onClick={() => setOpen(false)}>
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-on-primary">
            <Mic className="size-4" aria-hidden />
          </span>
          <span>Interview Coach</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              {user.role === 'admin' ? <span className="chip text-primary">Admin · Pro</span> : user.plan === 'pro' && <span className="chip text-primary">Pro</span>}
              <button onClick={logout} className="btn btn-ghost">
                <LogOut className="size-4" aria-hidden /> Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost">Log in</Link>
              <Link href="/signup" className="btn btn-primary">Sign up free</Link>
            </>
          )}
        </div>

        <button
          className="btn btn-ghost px-3 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-line-soft md:hidden">
          <div className="container-page flex flex-col gap-1 py-3">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(l.href)} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            {user ? (
              <button onClick={logout} className="btn btn-secondary mt-2">
                <LogOut className="size-4" aria-hidden /> Log out
              </button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/login" className="btn btn-secondary" onClick={() => setOpen(false)}>Log in</Link>
                <Link href="/signup" className="btn btn-primary" onClick={() => setOpen(false)}>Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
