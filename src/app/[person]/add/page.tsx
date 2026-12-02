import { Add } from '@/components/Add';

export default async function AddPage({ params }: { params: Promise<{ person: string }> }) {
  const { person } = await params;
  return <Add person={person} />;
}
