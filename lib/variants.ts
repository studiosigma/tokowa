export interface ProductVariantOption {
  label: string;
  price_delta: number;
}

export interface ProductVariantGroup {
  name: string;
  required?: boolean;
  options: ProductVariantOption[];
}

export interface SelectedCartVariant {
  group: string;
  option: string;
  price_delta: number;
}

export interface VariantPreset {
  id: string;
  label: string;
  badge: string;
  group: ProductVariantGroup;
}

export const VARIANT_PRESETS: VariantPreset[] = [
  {
    id: 'cup-size',
    label: 'Ukuran Cup',
    badge: 'Kuliner',
    group: {
      name: 'Ukuran',
      required: true,
      options: [
        { label: 'Regular', price_delta: 0 },
        { label: 'Large', price_delta: 5000 },
      ],
    },
  },
  {
    id: 'sugar-level',
    label: 'Tingkat Gula',
    badge: 'Minuman',
    group: {
      name: 'Tingkat Gula',
      required: true,
      options: [
        { label: 'Normal Sugar', price_delta: 0 },
        { label: 'Less Sugar', price_delta: 0 },
        { label: 'No Sugar', price_delta: 0 },
      ],
    },
  },
  {
    id: 'ice-level',
    label: 'Level Es',
    badge: 'Minuman',
    group: {
      name: 'Level Es',
      required: true,
      options: [
        { label: 'Normal Ice', price_delta: 0 },
        { label: 'Less Ice', price_delta: 0 },
        { label: 'Tanpa Es', price_delta: 0 },
      ],
    },
  },
  {
    id: 'salad-dressing',
    label: 'Pilihan Dressing',
    badge: 'Salad',
    group: {
      name: 'Dressing / Saus',
      required: true,
      options: [
        { label: 'Honey Yogurt', price_delta: 0 },
        { label: 'Roasted Sesame', price_delta: 0 },
        { label: 'Thousand Island', price_delta: 0 },
        { label: 'Extra Keju', price_delta: 4000 },
      ],
    },
  },
  {
    id: 'fashion-size',
    label: 'Ukuran (S - XL)',
    badge: 'Fashion',
    group: {
      name: 'Ukuran',
      required: true,
      options: [
        { label: 'S', price_delta: 0 },
        { label: 'M', price_delta: 0 },
        { label: 'L', price_delta: 0 },
        { label: 'XL', price_delta: 5000 },
      ],
    },
  },
];

export function normalizeVariantGroups(raw: unknown): ProductVariantGroup[] {
  if (!Array.isArray(raw)) return [];
  const groups: ProductVariantGroup[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rawGroup = item as Record<string, unknown>;
    const name = typeof rawGroup.name === 'string' ? rawGroup.name.trim() : '';
    if (!name || !Array.isArray(rawGroup.options)) continue;

    const options: ProductVariantOption[] = [];
    for (const opt of rawGroup.options) {
      if (!opt || typeof opt !== 'object') continue;
      const rawOpt = opt as Record<string, unknown>;
      const label = typeof rawOpt.label === 'string' ? rawOpt.label.trim() : '';
      if (!label) continue;
      const deltaNum = Number(rawOpt.price_delta);
      const price_delta = Number.isFinite(deltaNum) && deltaNum > 0 ? Math.round(deltaNum) : 0;
      options.push({ label, price_delta });
    }

    if (options.length > 0) {
      groups.push({
        name,
        required: rawGroup.required !== false,
        options,
      });
    }
  }

  return groups;
}

export function normalizeSelectedVariants(raw: unknown): SelectedCartVariant[] {
  if (!Array.isArray(raw)) return [];
  const selected: SelectedCartVariant[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rawItem = item as Record<string, unknown>;
    const group = typeof rawItem.group === 'string' ? rawItem.group.trim() : '';
    const option = typeof rawItem.option === 'string' ? rawItem.option.trim() : '';
    if (!group || !option) continue;
    const deltaNum = Number(rawItem.price_delta);
    const price_delta = Number.isFinite(deltaNum) && deltaNum > 0 ? Math.round(deltaNum) : 0;
    selected.push({ group, option, price_delta });
  }

  return selected;
}

export function getDefaultSelectedVariants(groups: ProductVariantGroup[]): SelectedCartVariant[] {
  return groups
    .filter((group) => group.options.length > 0)
    .map((group) => ({
      group: group.name,
      option: group.options[0].label,
      price_delta: Math.max(0, Number(group.options[0].price_delta) || 0),
    }));
}

export function computeVariantExtra(selected?: SelectedCartVariant[]): number {
  if (!selected || selected.length === 0) return 0;
  return selected.reduce((sum, item) => sum + Math.max(0, Number(item.price_delta) || 0), 0);
}

export function buildCartItemKey(
  productId: string | number,
  selected?: SelectedCartVariant[],
  note?: string
): string {
  const normalizedVariants = normalizeSelectedVariants(selected);
  const cleanNote = (note || '').trim();
  if (normalizedVariants.length === 0 && !cleanNote) {
    return String(productId);
  }
  const variantPart = normalizedVariants
    .map((v) => `${v.group.toLowerCase()}=${v.option.toLowerCase()}`)
    .join('|');
  const notePart = cleanNote.toLowerCase();
  return `${productId}::${variantPart}::${notePart}`;
}

export function formatSelectedVariantsText(selected?: SelectedCartVariant[]): string {
  if (!selected || selected.length === 0) return '';
  return selected.map((v) => `${v.group}: ${v.option}`).join(', ');
}
