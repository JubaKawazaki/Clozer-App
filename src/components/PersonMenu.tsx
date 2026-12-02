'use client';

import { Camera, HelpCircle, Home, Moon, Pencil, Repeat, Sun, UserMinus } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { peopleKey, type Person, type PersonId } from '@/lib/api';
import { useLargeScreen } from '@/lib/device';
import { personSummary, removePerson, renamePerson } from '@/lib/people';
import { rememberPerson } from '@/lib/person';
import { invalidate, useQuery } from '@/lib/query';
import { resizeImage, upload } from '@/lib/resize';
import { setTheme, useTheme } from '@/lib/theme';
import { tabFromPath } from './Nav';
import { Avatar } from './Avatar';
import { NameSheet } from './NameSheet';
import { Sheet, SheetButton } from './Sheet';

/** The current person's avatar. Tapping it offers switching person, editing their profile, and settings. */
export function PersonButton({ person, size = 40 }: { person: PersonId; size?: number }) {
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: people } = useQuery<Person[]>(peopleKey);
  const pathname = usePathname();
  const router = useRouter();
  const large = useLargeScreen();
  const theme = useTheme();
  const me = people?.find((p) => p.id === person);
  // A few people fit as buttons here; with more, Profiles is the way to switch.
  const others = (people ?? []).filter((p) => p.id !== person);
  const quickSwitch = others.length <= 2 ? others : [];

  const switchTo = (id: PersonId) => {
    setOpen(false);
    if (!large) rememberPerson(id);
    router.push(`/${id}/${tabFromPath(pathname)}`);
  };

  const remove = async () => {
    if (!me) return;
    const { items, outfits } = await personSummary(person).catch(() => ({ items: 0, outfits: 0 }));
    const lost = [items && `${items} piece${items === 1 ? '' : 's'}`, outfits && `${outfits} outfit${outfits === 1 ? '' : 's'}`]
      .filter(Boolean)
      .join(' and ');
    const msg = `Remove ${me.name}?${lost ? ` This deletes their ${lost} for good.` : ''} This can't be undone.`;
    if (!confirm(msg)) return;
    try {
      await removePerson(person);
      setOpen(false);
      router.replace(large ? '/' : '/?switch');
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await resizeImage(file, 600);
      await upload(`/api/people/${person}/photo`, blob);
      invalidate('/people');
      setOpen(false);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="grid size-tap place-items-center rounded-full"
        aria-label={`${me?.name ?? ''}: profile and settings`}
      >
        <Avatar person={me} size={size} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <div className="flex items-center gap-3 px-3 pb-3">
          <Avatar person={me} size={44} />
          <span className="font-serif text-title">{me?.name}</span>
        </div>
        {quickSwitch.map((p) => (
          <SheetButton key={p.id} icon={<Repeat size={20} />} onClick={() => switchTo(p.id)}>
            Switch to {p.name}
          </SheetButton>
        ))}
        <SheetButton icon={<Camera size={20} />} onClick={() => fileRef.current?.click()}>
          {busy ? 'Uploading…' : me?.photo ? 'Change photo' : 'Add a photo'}
        </SheetButton>
        <SheetButton
          icon={<Pencil size={20} />}
          onClick={() => {
            setOpen(false);
            setRenaming(true);
          }}
        >
          Rename
        </SheetButton>
        <SheetButton
          icon={theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          <span>
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            <span className="block text-caption text-muted">Just on this device</span>
          </span>
        </SheetButton>
        <SheetButton icon={<HelpCircle size={20} />} onClick={() => alert('The tour arrives in a later step.')}>
          How Clozer works
        </SheetButton>
        {/* Phones normally skip the picker for the last person; ?switch shows it anyway. */}
        <SheetButton icon={<Home size={20} />} onClick={() => router.push(large ? '/' : '/?switch')}>
          <span>
            Profiles
            <span className="block text-caption text-muted">Switch person or add someone</span>
          </span>
        </SheetButton>
        <SheetButton icon={<UserMinus size={20} />} tone="danger" onClick={remove}>
          Remove {me?.name}
        </SheetButton>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => onPhoto(e.target.files?.[0])}
        />
      </Sheet>
      <NameSheet
        open={renaming}
        title="Rename"
        initial={me?.name ?? ''}
        action="Save"
        onClose={() => setRenaming(false)}
        onSave={(name) => renamePerson(person, name)}
      />
    </>
  );
}
