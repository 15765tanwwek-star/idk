export interface GiftCountdownState {
  locked: boolean;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  targetLabel: string;
}

export const DEFAULT_GIFT_UNLOCK_YEAR = 2026;
export const DEFAULT_GIFT_UNLOCK_MONTH = 12; // December (1-indexed)
export const DEFAULT_GIFT_UNLOCK_DAY = 12;
export const DEFAULT_GIFT_UNLOCK_HOUR = 0;
export const DEFAULT_GIFT_UNLOCK_MINUTE = 0;

export function getDec12MidnightDate(year = DEFAULT_GIFT_UNLOCK_YEAR): Date {
  return new Date(
    year,
    DEFAULT_GIFT_UNLOCK_MONTH - 1,
    DEFAULT_GIFT_UNLOCK_DAY,
    DEFAULT_GIFT_UNLOCK_HOUR,
    DEFAULT_GIFT_UNLOCK_MINUTE,
    0,
    0
  );
}

export function formatUnlockTargetLabel(target: Date): string {
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = monthNames[target.getMonth()] ?? 'Dec';
  const day = target.getDate();
  const h24 = target.getHours();
  const min = String(target.getMinutes()).padStart(2, '0');
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${month} ${day} · ${h12}:${min} ${ampm}`;
}

export function toDatetimeLocalValue(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

/**
 * Resolves the initial Gift Box unlock schedule:
 * - Default: Dec 12 · 12:00 AM birthday reveal time.
 * - Supports overrides: 'now' (unlocked immediately), 'dec12' (Dec 12 12:00 AM), or ISO timestamp.
 */
export function resolveGiftUnlockSchedule(
  referenceNow: Date = new Date(),
  overrideValue?: string | null
): { targetDate: Date; targetLabel: string } {
  if (overrideValue === 'now') {
    return {
      targetDate: new Date(referenceNow.getTime() - 1000),
      targetLabel: 'Unlocked Now',
    };
  }
  if (overrideValue === 'dec12') {
    const dec12 = getDec12MidnightDate(DEFAULT_GIFT_UNLOCK_YEAR);
    return {
      targetDate: dec12,
      targetLabel: 'Dec 12 · 12:00 AM',
    };
  }
  if (overrideValue) {
    const parsed = new Date(overrideValue);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        targetDate: parsed,
        targetLabel: formatUnlockTargetLabel(parsed),
      };
    }
  }

  const dec12 = getDec12MidnightDate(DEFAULT_GIFT_UNLOCK_YEAR);
  return {
    targetDate: dec12,
    targetLabel: 'Dec 12 · 12:00 AM',
  };
}

export function resolveGiftUnlockDate(
  referenceNow: Date = new Date(),
  overrideValue?: string | null
): Date {
  return resolveGiftUnlockSchedule(referenceNow, overrideValue).targetDate;
}

/**
 * Computes deterministic lock status and DD:HH:MM:SS breakdown toward the target unlock timestamp.
 */
export function computeGiftCountdown(
  nowMs: number,
  targetMs: number,
  targetLabel = 'Dec 12 · 12:00 AM'
): GiftCountdownState {
  const remainingMs = Math.max(0, targetMs - nowMs);
  const locked = remainingMs > 0;

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    locked,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    targetLabel,
  };
}
