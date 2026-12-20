

export type TrendRange = 'day' | 'week' | 'month';

export const TREND_RANGES: readonly TrendRange[] = ['day', 'week', 'month'];

const DAY_BUCKET_COUNT = 7;
const WEEK_BUCKET_COUNT = 8;
const MONTH_BUCKET_COUNT = 12;

function copy(value: Date): Date {
  return new Date(value.getTime());
}

function addDays(value: Date, days: number): Date {
  const date = copy(value);
  date.setDate(date.getDate() + days);
  return date;
}

function addMonths(value: Date, months: number): Date {
  const date = copy(value);
  date.setMonth(date.getMonth() + months);
  return date;
}

export function startOfToday(now: Date): Date {
  const date = copy(now);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function startOfWeek(now: Date): Date {
  const date = startOfToday(now);
  const offset = (date.getDay() + 6) % 7;
  return addDays(date, -offset);
}

export function startOfMonth(now: Date): Date {
  const date = startOfToday(now);
  date.setDate(1);
  return date;
}

export function formatDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMonth(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function buildDayBuckets(now: Date): string[] {
  const today = startOfToday(now);
  return Array.from({ length: DAY_BUCKET_COUNT }, (_, index) =>
    formatDay(addDays(today, index - (DAY_BUCKET_COUNT - 1))),
  );
}

export function buildWeekBuckets(now: Date): string[] {
  const monday = startOfWeek(now);
  return Array.from({ length: WEEK_BUCKET_COUNT }, (_, index) =>
    formatDay(addDays(monday, (index - (WEEK_BUCKET_COUNT - 1)) * 7)),
  );
}

export function buildMonthBuckets(now: Date): string[] {
  const base = startOfMonth(now);
  return Array.from({ length: MONTH_BUCKET_COUNT }, (_, index) =>
    formatMonth(addMonths(base, index - (MONTH_BUCKET_COUNT - 1))),
  );
}

export function buildTrendBuckets(range: TrendRange, now: Date): string[] {
  switch (range) {
    case 'week':
      return buildWeekBuckets(now);
    case 'month':
      return buildMonthBuckets(now);
    case 'day':
    default:
      return buildDayBuckets(now);
  }
}

export function trendWindowStart(range: TrendRange, now: Date): Date {
  switch (range) {
    case 'week':
      return addDays(startOfWeek(now), -(WEEK_BUCKET_COUNT - 1) * 7);
    case 'month':
      return addMonths(startOfMonth(now), -(MONTH_BUCKET_COUNT - 1));
    case 'day':
    default:
      return addDays(startOfToday(now), -(DAY_BUCKET_COUNT - 1));
  }
}

export function resolveBucketKey(date: Date, range: TrendRange): string {
  switch (range) {
    case 'week':
      return formatDay(startOfWeek(date));
    case 'month':
      return formatMonth(date);
    case 'day':
    default:
      return formatDay(date);
  }
}
