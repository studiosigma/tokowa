export interface VisitedStoreRecord {
  slug: string;
  storeName: string;
  logoUrl?: string | null;
  storeCategory?: string | null;
  visitedAt: string;
  isFavorite?: boolean;
}

export interface LocalOrderItemRecord {
  name: string;
  quantity: number;
  price: number;
  variantText?: string;
  note?: string;
}

export interface LocalOrderRecord {
  id: string;
  storeSlug: string;
  storeName: string;
  createdAt: string;
  totalPrice: number;
  itemsCount: number;
  orderMode: 'dine-in' | 'delivery';
  tableNumber?: string;
  items: LocalOrderItemRecord[];
}

const VISITED_STORES_KEY = 'tokowa-customer-visited-stores';
const LOCAL_ORDERS_KEY = 'tokowa-customer-order-history';
const MAX_VISITED = 12;
const MAX_ORDERS = 25;

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function getVisitedStores(): VisitedStoreRecord[] {
  const raw = readStorage<unknown>(VISITED_STORES_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is VisitedStoreRecord =>
      Boolean(item && typeof item === 'object' && typeof (item as VisitedStoreRecord).slug === 'string')
  );
}

export function recordVisitedStore(input: {
  slug: string;
  storeName: string;
  logoUrl?: string | null;
  storeCategory?: string | null;
}): void {
  if (!input.slug || !input.storeName) return;
  const current = getVisitedStores();
  const existing = current.find((item) => item.slug === input.slug);
  const updatedEntry: VisitedStoreRecord = {
    slug: input.slug,
    storeName: input.storeName,
    logoUrl: input.logoUrl ?? existing?.logoUrl ?? null,
    storeCategory: input.storeCategory ?? existing?.storeCategory ?? null,
    visitedAt: new Date().toISOString(),
    isFavorite: Boolean(existing?.isFavorite),
  };

  const merged = [updatedEntry, ...current.filter((item) => item.slug !== input.slug)].slice(
    0,
    MAX_VISITED
  );
  writeStorage(VISITED_STORES_KEY, merged);
}

export function isStoreFavorited(slug: string): boolean {
  if (!slug) return false;
  return Boolean(getVisitedStores().find((item) => item.slug === slug)?.isFavorite);
}

export function toggleFavoriteStore(input: {
  slug: string;
  storeName: string;
  logoUrl?: string | null;
  storeCategory?: string | null;
}): boolean {
  if (!input.slug) return false;
  const current = getVisitedStores();
  const existing = current.find((item) => item.slug === input.slug);
  const nextFavorite = !Boolean(existing?.isFavorite);

  const updatedEntry: VisitedStoreRecord = {
    slug: input.slug,
    storeName: input.storeName,
    logoUrl: input.logoUrl ?? existing?.logoUrl ?? null,
    storeCategory: input.storeCategory ?? existing?.storeCategory ?? null,
    visitedAt: existing?.visitedAt || new Date().toISOString(),
    isFavorite: nextFavorite,
  };

  const merged = [updatedEntry, ...current.filter((item) => item.slug !== input.slug)].slice(
    0,
    MAX_VISITED
  );
  writeStorage(VISITED_STORES_KEY, merged);
  return nextFavorite;
}

export function getLocalOrders(): LocalOrderRecord[] {
  const raw = readStorage<unknown>(LOCAL_ORDERS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is LocalOrderRecord =>
      Boolean(item && typeof item === 'object' && typeof (item as LocalOrderRecord).id === 'string')
  );
}

export function recordLocalOrder(entry: Omit<LocalOrderRecord, 'id' | 'createdAt'>): void {
  if (!entry.storeSlug || !Array.isArray(entry.items) || entry.items.length === 0) return;
  const current = getLocalOrders();
  const newOrder: LocalOrderRecord = {
    ...entry,
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  writeStorage(LOCAL_ORDERS_KEY, [newOrder, ...current].slice(0, MAX_ORDERS));
}

export function clearLocalOrders(): void {
  writeStorage(LOCAL_ORDERS_KEY, []);
}
