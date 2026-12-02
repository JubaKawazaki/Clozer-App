/** A person's URL id (a slug of their name, made by the server). */
export type PersonId = string;
export type Category = 'headwear' | 'outerwear' | 'top' | 'bottom' | 'shoes';
export type WeatherTag = 'hot' | 'warm' | 'cool' | 'cold' | 'rainy' | 'windy';
export type Temperature = 'hot' | 'warm' | 'cool' | 'cold';

export interface Person {
  id: PersonId;
  name: string;
  photo: string | null;
}

export interface AppConfig {
  idleTimeoutSeconds: number;
  /** "Make it perfect" (AI product shots) is set up. */
  ai: boolean;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await res.json().then((j) => j.error, () => res.statusText);
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: <T = void>(path: string, body?: unknown) => request<T>('DELETE', path, body),
};

/** Image paths are stored relative to the images folder. */
export const img = (p: string | null | undefined) => (p ? `/images/${p}` : undefined);

export const CATEGORIES: { id: Category; label: string; one: string }[] = [
  { id: 'headwear', label: 'Headwear', one: 'Headwear' },
  { id: 'outerwear', label: 'Outerwear', one: 'Outerwear' },
  { id: 'top', label: 'Tops', one: 'Top' },
  { id: 'bottom', label: 'Bottoms', one: 'Bottom' },
  { id: 'shoes', label: 'Shoes', one: 'Shoes' },
];

export const WEATHER: { id: WeatherTag; label: string }[] = [
  { id: 'hot', label: 'Hot' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'cold', label: 'Cold' },
  { id: 'rainy', label: 'Rainy' },
  { id: 'windy', label: 'Windy' },
];
export const TEMPERATURES: Temperature[] = ['hot', 'warm', 'cool', 'cold'];

/** Rows that can hold more than one piece (layers). */
export const LAYERED: Category[] = ['outerwear', 'top'];
export const MAX_LAYERS = 3;

export const stylesKey = '/styles';

export const itemsKey = (person: PersonId) => `/items?person=${person}`;
export const outfitsKey = (person: PersonId) => `/outfits?person=${person}`;
export const wornKey = (person: PersonId) => `/wear?person=${person}`;
export const suggestionKey = (person: PersonId) => `/suggestion?person=${person}`;
export const peopleKey = '/people';
