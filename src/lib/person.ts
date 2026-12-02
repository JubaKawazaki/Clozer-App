import type { PersonId } from './api';

const KEY = 'closet.person';

export function rememberedPerson(): PersonId | null {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

export function rememberPerson(id: PersonId | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: just pick each time */
  }
}
