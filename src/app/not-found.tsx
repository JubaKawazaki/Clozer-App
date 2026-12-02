import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="max-w-sm">
        <p className="font-serif text-title">This page isn&apos;t here</p>
        <p className="mt-2 text-label text-muted">The link may be old, or the piece was removed.</p>
      </div>
      <Link
        href="/"
        className="flex min-h-12 items-center justify-center rounded-full bg-ink px-6 text-label font-medium text-on-ink"
      >
        Back to people
      </Link>
    </main>
  );
}
