export default function BuildPage() {
  return (
    <Placeholder title="Build" note="The outfit builder lands in step 4." />
  );
}

function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
      <h1 className="font-serif text-display">{title}</h1>
      <p className="text-body text-muted">{note}</p>
    </div>
  );
}
