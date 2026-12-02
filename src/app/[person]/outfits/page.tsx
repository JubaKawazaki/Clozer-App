import { Suspense } from 'react';
import { Outfits } from '@/components/Outfits';

export default async function OutfitsPage({ params }: { params: Promise<{ person: string }> }) {
  const { person } = await params;
  return (
    <Suspense fallback={null}>
      <Outfits person={person} />
    </Suspense>
  );
}
