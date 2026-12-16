// Live Bangladesh Standard Time (Asia/Dhaka, UTC+6) shop status helper.
// Janata Hardware Store hours: Wed – Mon 10:00 AM – 8:00 PM | Tuesday: Closed.

export interface DhakaShopStatus {
  isOpen: boolean;
  isTuesday: boolean;
  todayRow: 'open' | 'closed';
  dhakaHour: number;
  dhakaMinute: number;
}

const DHAKA_UTC_OFFSET_MS = 6 * 60 * 60 * 1000;
const OPEN_HOUR = 10;
const CLOSE_HOUR = 20;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function extractDhakaClock(now: Date): { weekday: number; hour: number; minute: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const parts = formatter.formatToParts(now);
    const weekdayPart = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hourPart = parts.find((p) => p.type === 'hour')?.value ?? '';
    const minutePart = parts.find((p) => p.type === 'minute')?.value ?? '';

    const weekday = WEEKDAY_INDEX[weekdayPart];
    const hour = Number(hourPart);
    const minute = Number(minutePart);

    if (
      weekday !== undefined &&
      Number.isFinite(hour) &&
      Number.isFinite(minute)
    ) {
      return { weekday, hour: hour % 24, minute };
    }
  } catch {
    // Fall back to fixed UTC+6 calculation (Bangladesh has no DST)
  }

  const shifted = new Date(now.getTime() + DHAKA_UTC_OFFSET_MS);
  return {
    weekday: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/**
 * Calculates whether Janata Hardware Store is currently open in Asia/Dhaka (UTC+6).
 * Wed–Mon: 10:00 AM – 8:00 PM (10:00 <= t < 20:00). Tuesday: Closed all day.
 */
export function getDhakaShopStatus(now: Date = new Date()): DhakaShopStatus {
  const { weekday, hour, minute } = extractDhakaClock(now);
  const isTuesday = weekday === 2;
  const isOpen = !isTuesday && hour >= OPEN_HOUR && hour < CLOSE_HOUR;

  return {
    isOpen,
    isTuesday,
    todayRow: isTuesday ? 'closed' : 'open',
    dhakaHour: hour,
    dhakaMinute: minute,
  };
}

export function formatSyncTimestamp(date: Date, language: 'en' | 'bn'): string {
  try {
    return new Intl.DateTimeFormat(language === 'bn' ? 'bn-BD' : 'en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    const shifted = new Date(date.getTime() + DHAKA_UTC_OFFSET_MS);
    const h = shifted.getUTCHours();
    const m = String(shifted.getUTCMinutes()).padStart(2, '0');
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${suffix}`;
  }
}

export function formatDhakaDate(date: Date = new Date(), language: 'en' | 'bn' = 'en'): string {
  try {
    return new Intl.DateTimeFormat(language === 'bn' ? 'bn-BD' : 'en-GB', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    const shifted = new Date(date.getTime() + DHAKA_UTC_OFFSET_MS);
    const day = String(shifted.getUTCDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day} ${months[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()}`;
  }
}
