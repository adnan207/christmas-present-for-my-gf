export interface ChristmasCountdown {
  daysRemaining: number;
  isChristmasDay: boolean;
  label: string;
}

export function getChristmasCountdown(now = new Date()): ChristmasCountdown {
  const year = now.getFullYear();
  const todayStart = new Date(year, now.getMonth(), now.getDate());
  let target = new Date(year, 11, 25); // December 25

  if (todayStart.getTime() > target.getTime()) {
    target = new Date(year + 1, 11, 25);
  }

  const diffMs = target.getTime() - todayStart.getTime();
  const daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const isChristmasDay = daysRemaining === 0;

  return {
    daysRemaining,
    isChristmasDay,
    label: isChristmasDay ? 'Hari Natal' : 'hari menuju Natal',
  };
}

export function triggerSubtleHaptic(durationMs = 12): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore if blocked by browser policy.
    }
  }
}
