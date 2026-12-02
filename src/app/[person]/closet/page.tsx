import { Closet } from '@/components/Closet';

export default async function ClosetPage({ params }: { params: Promise<{ person: string }> }) {
  const { person } = await params;
  return <Closet person={person} />;
}
