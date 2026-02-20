import { describe, it, expect } from 'vitest';
import { getLastWorkingDay, resolveSince } from './since.js';

describe('getLastWorkingDay', () => {
  // 2026 Feb calendar: 16=Mon, 17=Tue, 18=Wed, 19=Thu, 20=Fri, 21=Sat, 22=Sun

  it('returns Friday for Monday', () => {
    const monday = new Date(Date.UTC(2026, 1, 16, 10, 0, 0));
    const result = new Date(getLastWorkingDay(monday));
    expect(result.getUTCDay()).toBe(5); // Friday
    expect(result.getUTCDate()).toBe(13);
  });

  it('returns Friday for Sunday', () => {
    const sunday = new Date(Date.UTC(2026, 1, 22, 10, 0, 0));
    const result = new Date(getLastWorkingDay(sunday));
    expect(result.getUTCDay()).toBe(5); // Friday
    expect(result.getUTCDate()).toBe(20);
  });

  it('returns previous day for Tuesday', () => {
    const tuesday = new Date(Date.UTC(2026, 1, 17, 10, 0, 0));
    const result = new Date(getLastWorkingDay(tuesday));
    expect(result.getUTCDay()).toBe(1); // Monday
    expect(result.getUTCDate()).toBe(16);
  });

  it('returns previous day for Wednesday', () => {
    const wednesday = new Date(Date.UTC(2026, 1, 18, 10, 0, 0));
    const result = new Date(getLastWorkingDay(wednesday));
    expect(result.getUTCDay()).toBe(2); // Tuesday
    expect(result.getUTCDate()).toBe(17);
  });

  it('returns Friday for Saturday', () => {
    const saturday = new Date(Date.UTC(2026, 1, 21, 10, 0, 0));
    const result = new Date(getLastWorkingDay(saturday));
    expect(result.getUTCDay()).toBe(5); // Friday
    expect(result.getUTCDate()).toBe(20);
  });

  it('sets time to start of day', () => {
    const tuesday = new Date(Date.UTC(2026, 1, 17, 15, 30, 0));
    const result = new Date(getLastWorkingDay(tuesday));
    expect(result.getUTCHours()).toBe(0);
    expect(result.getUTCMinutes()).toBe(0);
  });
});

describe('resolveSince', () => {
  it('returns "24 hours ago" for undefined', () => {
    expect(resolveSince(undefined)).toBe('24 hours ago');
  });

  it('returns "24 hours ago" for "24h"', () => {
    expect(resolveSince('24h')).toBe('24 hours ago');
  });

  it('returns ISO date for "last-working-day"', () => {
    const result = resolveSince('last-working-day');
    expect(() => new Date(result)).not.toThrow();
    expect(new Date(result).getTime()).not.toBeNaN();
  });

  it('passes through custom timeframes', () => {
    expect(resolveSince('2 days ago')).toBe('2 days ago');
    expect(resolveSince('1 week ago')).toBe('1 week ago');
  });
});
