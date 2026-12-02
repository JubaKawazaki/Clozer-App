'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useRef } from 'react';

/**
 * A tiny inline script that must run before the first paint (the theme). Returning it from
 * useServerInsertedHTML keeps React from rendering a <script> itself, which React 19 warns
 * about, and the server inserts it ahead of the page content so it runs during parsing.
 */
export function InlineScript({ html }: { html: string }) {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: html }} />;
  });
  return null;
}
