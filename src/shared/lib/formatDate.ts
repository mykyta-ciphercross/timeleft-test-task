/**
 * Date formatting on top of Hermes `Intl.DateTimeFormat`.
 *
 * Spike results on Hermes/iOS (milestone 1):
 *  - IANA `timeZone` works (Europe/Paris, America/Sao_Paulo, Australia/Melbourne…)
 *  - an unknown zone THROWS → always go through `isValidTimeZone`
 *  - `formatToParts` works
 *  - `Intl.RelativeTimeFormat` is NOT available → "Today"/"Tomorrow" are computed here
 *
 * Every function takes an optional `locale` and `timeZone` so tests can pin them.
 * Omitted → device locale and device time zone (decision D1).
 */

export interface FormatOptions {
  /** BCP 47 locale; `undefined` = device locale. */
  locale?: string;
  /** IANA zone; `undefined` = device zone. */
  timeZone?: string;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function formatter(options: Intl.DateTimeFormatOptions & { locale?: string }) {
  const { locale, ...rest } = options;
  const cacheKey = JSON.stringify([locale ?? '', rest]);
  let f = formatterCache.get(cacheKey);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, rest);
    formatterCache.set(cacheKey, f);
  }
  return f;
}

export function isValidTimeZone(timeZone: string | undefined | null): timeZone is string {
  if (!timeZone) return false;
  try {
    formatter({ timeZone });
    return true;
  } catch {
    return false;
  }
}

const zoneOrDevice = (timeZone?: string) => (isValidTimeZone(timeZone) ? timeZone : undefined);

/**
 * Calendar date (y, m, d) of an instant as seen in a time zone.
 * Pinned to the Gregorian calendar and Latin digits: with the device locale, ar-SA (Hijri),
 * fa-IR (Persian) or Arabic-Indic digits would make the numbers wrong or NaN.
 */
function calendarDay(date: Date, timeZone?: string) {
  const parts = formatter({
    locale: 'en-US',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: zoneOrDevice(timeZone),
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Whole calendar days from `now` to `date` in the given zone (0 = same day, 1 = tomorrow). */
export function calendarDaysBetween(now: Date, date: Date, timeZone?: string): number {
  const a = calendarDay(now, timeZone);
  const b = calendarDay(date, timeZone);
  const MS_PER_DAY = 86_400_000;
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / MS_PER_DAY,
  );
}

/** "Today" · "Tomorrow" · "Yesterday" · "Wednesday 13 April" · "Wednesday 13 April 2027". */
export function formatEventDay(date: Date, now: Date, options: FormatOptions = {}): string {
  const timeZone = zoneOrDevice(options.timeZone);
  const diff = calendarDaysBetween(now, date, timeZone);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';

  const sameYear = calendarDay(date, timeZone).year === calendarDay(now, timeZone).year;
  return formatter({
    locale: options.locale,
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}

/** Absolute date, never relative — for text read later (sharing): "Saturday 5 December". */
export function formatEventDate(date: Date, now: Date, options: FormatOptions = {}): string {
  const timeZone = zoneOrDevice(options.timeZone);
  const sameYear = calendarDay(date, timeZone).year === calendarDay(now, timeZone).year;
  return formatter({
    locale: options.locale,
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}

/** Clock time in the locale's own 12/24 h convention, e.g. "20:30" or "8:30 PM". */
export function formatEventTime(date: Date, options: FormatOptions = {}): string {
  return formatter({
    locale: options.locale,
    timeZone: zoneOrDevice(options.timeZone),
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Day of week of an instant in a zone: 0 = Sunday … 6 = Saturday (locale-independent). */
export function weekdayIndex(date: Date, timeZone?: string): number {
  const name = formatter({
    locale: 'en-US',
    weekday: 'short',
    timeZone: zoneOrDevice(timeZone),
  }).format(date);
  return WEEKDAYS.indexOf(name);
}

/** The device's IANA zone, e.g. "Europe/Madrid". */
export function deviceTimeZone(): string | undefined {
  return formatter({}).resolvedOptions().timeZone;
}

/**
 * True when wall-clock time in `timeZone` differs from the device's at that instant —
 * used to decide whether the details screen shows "20:30 in Paris" (D1).
 */
export function differsFromDeviceTime(date: Date, timeZone: string, deviceZone?: string): boolean {
  if (!isValidTimeZone(timeZone)) return false;
  const opts = { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' } as const;
  const there = formatter({ ...opts, timeZone }).format(date);
  const here = formatter({ ...opts, timeZone: zoneOrDevice(deviceZone) }).format(date);
  return there !== here;
}
