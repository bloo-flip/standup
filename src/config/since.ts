export function getLastWorkingDay(from: Date = new Date()): string {
  const day = from.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat

  let daysBack: number;
  if (day === 0) {
    // Sunday → go back to Friday
    daysBack = 2;
  } else if (day === 1) {
    // Monday → go back to Friday
    daysBack = 3;
  } else {
    // Tue-Sat → go back 1 day
    daysBack = 1;
  }

  const target = new Date(from);
  target.setUTCDate(target.getUTCDate() - daysBack);
  target.setUTCHours(0, 0, 0, 0);

  return target.toISOString();
}

export function resolveSince(value?: string): string {
  if (!value || value === '24h' || value === '24 hours ago') {
    return '24 hours ago';
  }

  if (value === 'last-working-day') {
    return getLastWorkingDay();
  }

  // Pass through any other git-compatible timeframe
  return value;
}
