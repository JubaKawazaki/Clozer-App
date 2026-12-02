import { Suspense } from 'react';
import { Build } from '@/components/Build';

export default async function BuildPage({ params }: { params: Promise<{ person: string }> }) {
  const { person } = await params;
  return (
    <Suspense fallback={null}>
      <Build person={person} />
    </Suspense>
  );
}
