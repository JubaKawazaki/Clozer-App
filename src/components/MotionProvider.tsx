'use client';

import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';

/** Respect the device's "reduce motion" setting across every animation in the app. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
