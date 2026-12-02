'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="max-w-sm">
        <p className="font-serif text-title">Something went wrong</p>
        <p className="mt-2 text-label text-muted">Your closet is still there. Try loading the page again.</p>
      </div>
      <button
        onClick={reset}
        className="flex min-h-12 items-center justify-center rounded-full bg-ink px-6 text-label font-medium text-on-ink"
      >
        Try again
      </button>
    </main>
  );
}
