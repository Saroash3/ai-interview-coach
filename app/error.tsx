'use client';
// Shown when a page crashes. Offers a retry instead of a blank screen.
import { AlertTriangle } from 'lucide-react';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page max-w-xl py-16 text-center">
      <AlertTriangle className="mx-auto size-8 text-warning" aria-hidden />
      <h1 className="mt-3 text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">This is usually temporary (for example the database was slow to wake up).</p>
      <button onClick={reset} className="btn btn-primary mt-6">Try again</button>
    </div>
  );
}
