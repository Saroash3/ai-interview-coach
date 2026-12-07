// Simple footer with the info pages.
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-line-soft py-8 text-sm text-muted">
      <div className="container-page flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>AI Interview Coach · a university prototype. Sample data only.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/about" className="hover:text-fg">How scoring works</Link>
          <Link href="/pricing" className="hover:text-fg">Pricing</Link>
          <Link href="/feedback" className="hover:text-fg">Testing log</Link>
        </div>
      </div>
    </footer>
  );
}
