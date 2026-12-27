export const ORDERED_DAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export type IndonesianDay = (typeof ORDERED_DAYS)[number];

export interface DayOperatingHours {
  day: IndonesianDay;
  is_open: boolean;
  open: string;
  close: string;
}

export const DEFAULT_OPERATING_HOURS: DayOperatingHours[] = [
  { day: 'Senin', is_open: true, open: '08:00', close: '21:00' },
  { day: 'Selasa', is_open: true, open: '08:00', close: '21:00' },
  { day: 'Rabu', is_open: true, open: '08:00', close: '21:00' },
  { day: 'Kamis', is_open: true, open: '08:00', close: '21:00' },
  { day: 'Jumat', is_open: true, open: '08:00', close: '21:00' },
  { day: 'Sabtu', is_open: true, open: '09:00', close: '21:00' },
  { day: 'Minggu', is_open: true, open: '09:00', close: '18:00' },
];

export const OPERATING_HOURS_PRESETS: Array<{
  id: string;
  label: string;
  schedule: DayOperatingHours[];
}> = [
  {
    id: 'everyday',
    label: 'Setiap Hari (08:00 - 21:00)',
    schedule: ORDERED_DAYS.map((day) => ({
      day,
      is_open: true,
      open: '08:00',
      close: '21:00',
    })),
  },
  {
    id: 'weekdays-sat',
    label: 'Senin - Sabtu (Minggu Libur)',
    schedule: ORDERED_DAYS.map((day) => ({
      day,
      is_open: day !== 'Minggu',
      open: '08:00',
      close: day === 'Sabtu' ? '17:00' : '20:00',
    })),
  },
  {
    id: 'always-open',
    label: 'Buka 24 Jam',
    schedule: ORDERED_DAYS.map((day) => ({
      day,
      is_open: true,
      open: '00:00',
      close: '23:59',
    })),
  },
];

const sanitizeTimeString = (val: unknown, fallback: string): string => {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^\d{2}:\d{2}$/.test(trimmed) ? trimmed : fallback;
};

export function normalizeOperatingHours(raw: unknown): DayOperatingHours[] {
  const byDay = new Map<string, Record<string, unknown>>();
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (entry && typeof entry === 'object' && 'day' in entry) {
        const dayKey = String((entry as Record<string, unknown>).day || '').trim().toLowerCase();
        if (dayKey) byDay.set(dayKey, entry as Record<string, unknown>);
      }
    }
  }

  return DEFAULT_OPERATING_HOURS.map((fallback) => {
    const matched = byDay.get(fallback.day.toLowerCase());
    if (!matched) return { ...fallback };
    return {
      day: fallback.day,
      is_open: matched.is_open !== false,
      open: sanitizeTimeString(matched.open, fallback.open),
      close: sanitizeTimeString(matched.close, fallback.close),
    };
  });
}

const WEEKDAY_EN_TO_ID: Record<string, IndonesianDay> = {
  Mon: 'Senin',
  Tue: 'Selasa',
  Wed: 'Rabu',
  Thu: 'Kamis',
  Fri: 'Jumat',
  Sat: 'Sabtu',
  Sun: 'Minggu',
};

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
};

export function getJakartaNowParts(date = new Date()): {
  dayName: IndonesianDay;
  minutesNow: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);

    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || '8') % 24;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');
    return {
      dayName: WEEKDAY_EN_TO_ID[weekday] || 'Senin',
      minutesNow: hour * 60 + minute,
    };
  } catch {
    return { dayName: 'Senin', minutesNow: 12 * 60 };
  }
}

export function getTodayOperatingSummary(
  rawHours: unknown,
  isStoreActive: boolean,
  now = new Date()
) {
  const schedule = normalizeOperatingHours(rawHours);
  const { dayName, minutesNow } = getJakartaNowParts(now);
  const todayItem = schedule.find((d) => d.day === dayName) || schedule[0];

  if (!todayItem.is_open) {
    return {
      todayDay: dayName,
      todayHoursText: 'Libur',
      isOpenNow: false,
      schedule,
    };
  }

  const openMin = toMinutes(todayItem.open);
  const closeMin = toMinutes(todayItem.close);
  const inRange =
    closeMin >= openMin
      ? minutesNow >= openMin && minutesNow <= closeMin
      : minutesNow >= openMin || minutesNow <= closeMin;

  const is24h = todayItem.open === '00:00' && todayItem.close === '23:59';
  return {
    todayDay: dayName,
    todayHoursText: is24h ? 'Buka 24 Jam' : `${todayItem.open} - ${todayItem.close} WIB`,
    isOpenNow: isStoreActive && inRange,
    schedule,
  };
}
