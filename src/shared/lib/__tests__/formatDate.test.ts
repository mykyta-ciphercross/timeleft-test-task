import {
  calendarDaysBetween,
  differsFromDeviceTime,
  formatEventDay,
  formatEventTime,
  isValidTimeZone,
} from '../formatDate';

// Pin locale and zone: CI machines and simulators differ.
const paris = { locale: 'en-GB', timeZone: 'Europe/Paris' };
const now = new Date('2026-12-01T10:00:00Z'); // Tue 1 Dec 2026, 11:00 in Paris

describe('calendarDaysBetween', () => {
  it('counts calendar days in the given zone, not 24 h blocks', () => {
    // 23:30 Paris on 1 Dec vs 00:30 Paris on 2 Dec: 1 h apart, but tomorrow
    const late = new Date('2026-12-01T22:30:00Z');
    const afterMidnight = new Date('2026-12-01T23:30:00Z');
    expect(calendarDaysBetween(late, afterMidnight, 'Europe/Paris')).toBe(1);
    // …but in New York both are still 1 Dec
    expect(calendarDaysBetween(late, afterMidnight, 'America/New_York')).toBe(0);
  });

  it('is not fooled by non-Gregorian device locales (Hijri, Persian, Arabic-Indic digits)', () => {
    const realFormat = Intl.DateTimeFormat;
    const spy = jest
      .spyOn(Intl, 'DateTimeFormat')
      .mockImplementation((locale, options) => new realFormat(locale ?? 'ar-SA', options));
    try {
      // 31 Dec → 1 Jan crosses a Gregorian month and year boundary
      expect(
        calendarDaysBetween(
          new Date('2026-12-31T12:00:00Z'),
          new Date('2027-01-01T12:00:00Z'),
          'Europe/Paris',
        ),
      ).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('formatEventDay', () => {
  it.each([
    ['2026-12-01T19:30:00Z', 'Today'],
    ['2026-12-02T07:00:00Z', 'Tomorrow'],
    ['2026-11-30T19:00:00Z', 'Yesterday'],
    ['2026-12-05T19:30:00Z', 'Saturday 5 December'],
  ])('%s → %s', (iso, expected) => {
    expect(formatEventDay(new Date(iso), now, paris)).toBe(expected);
  });

  it('adds the year for another year (ICU punctuation varies, so match loosely)', () => {
    expect(formatEventDay(new Date('2027-04-13T18:00:00Z'), now, paris)).toMatch(
      /^Tuesday,? 13 April 2027$/,
    );
  });
});

describe('formatEventTime', () => {
  const date = new Date('2026-12-05T19:30:00Z');

  it('formats in the requested zone', () => {
    expect(formatEventTime(date, paris)).toBe('20:30');
    expect(formatEventTime(date, { locale: 'en-GB', timeZone: 'America/Sao_Paulo' })).toBe('16:30');
  });

  it("respects the locale's 12/24 h convention", () => {
    expect(formatEventTime(date, { locale: 'en-US', timeZone: 'Europe/Paris' })).toMatch(
      /^8:30\sPM$/,
    );
  });

  it('falls back to the device zone instead of throwing on an unknown zone', () => {
    expect(() => formatEventTime(date, { locale: 'en-GB', timeZone: 'Mars/Base' })).not.toThrow();
  });
});

describe('time zone helpers', () => {
  it('validates IANA zones', () => {
    expect(isValidTimeZone('Europe/Lisbon')).toBe(true);
    expect(isValidTimeZone('Mars/Base')).toBe(false);
    expect(isValidTimeZone(undefined)).toBe(false);
  });

  it('detects when city time differs from device time', () => {
    const date = new Date('2026-12-05T19:30:00Z');
    expect(differsFromDeviceTime(date, 'Europe/Paris', 'Europe/Madrid')).toBe(false); // both CET
    expect(differsFromDeviceTime(date, 'Europe/London', 'Europe/Madrid')).toBe(true);
  });
});
