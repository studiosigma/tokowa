const ALLOWED_FONTS = new Set([
  'Inter',
  'Roboto',
  'Montserrat',
  'Outfit',
  'Poppins',
]);

export function sanitizeHexColor(
  value?: string | null,
  fallback = '#22c55e'
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function darkenHexColor(hex: string, amount = 0.14): string {
  const safe = sanitizeHexColor(hex);
  const num = parseInt(safe.slice(1), 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 255) * (1 - amount)));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export function sanitizeFontFamily(
  value?: string | null,
  fallback = 'Inter'
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return ALLOWED_FONTS.has(trimmed) ? trimmed : fallback;
}
