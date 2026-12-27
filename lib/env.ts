export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      !url.includes('mock-example') &&
      !anonKey.includes('mock-anon-key')
  );
}

export function isMockMode(): boolean {
  if (isSupabaseConfigured()) return false;
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_MOCK === 'true'
  );
}

export function getSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://toko-wa-eight.vercel.app';
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.substring(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

export const STORE_CATEGORIES = [
  'Kuliner & Minuman',
  'Sembako & Harian',
  'Fashion & Aksesoris',
  'Kecantikan & Kesehatan',
  'Elektronik & Gadget',
  'Hobi & Rumah Tangga',
  'Jasa & Lainnya',
  'Umum',
] as const;

export const RESERVED_STORE_SLUGS = new Set([
  'admin',
  'api',
  'auth',
  'dashboard',
  'delete-account',
  'explore',
  'forgot-password',
  'login',
  'offline',
  'privacy',
  'reset-password',
  'robots.txt',
  'setup',
  'sitemap.xml',
  'terms',
]);

export function isReservedStoreSlug(slug: string): boolean {
  return RESERVED_STORE_SLUGS.has((slug || '').trim().toLowerCase());
}
