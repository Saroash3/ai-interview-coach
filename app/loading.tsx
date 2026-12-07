// Shown while a page is loading on the server.
export default function Loading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-surface-alt" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />)}
      </div>
      <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}
