/**
 * Revision days are the weekdays on which the user revises. They use
 * JavaScript's `Date#getDay()` numbering: 0 = Sunday ... 6 = Saturday.
 *
 * They only decide WHICH days the user revises. They never change how many
 * pages a werd holds (`dailyCapacity` is pages per revision day).
 */
export const ALL_REVISION_DAYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/**
 * Plans saved before revisionDays existed (or a missing/empty value) revise
 * every day.
 */
export function normalizeRevisionDays(days?: readonly number[] | null) {
  if (!Array.isArray(days)) {
    return [...ALL_REVISION_DAYS];
  }
  const valid = Array.from(
    new Set(days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6)),
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : [...ALL_REVISION_DAYS];
}

function addDays(date: Date, n: number): Date {
  const next = new Date(date.getTime());
  // Calendar arithmetic (not +24h) so DST shifts can't skip or repeat a day.
  next.setDate(next.getDate() + n);
  return next;
}

export function isRevisionDay(
  days: readonly number[] | null | undefined,
  date: Date = new Date(),
): boolean {
  return normalizeRevisionDays(days).includes(date.getDay());
}

/**
 * Days from [from] until the next revision day: 0 when [from] itself is one,
 * otherwise 1..6.
 */
export function daysUntilNextRevisionDay(
  days: readonly number[] | null | undefined,
  from: Date = new Date(),
): number {
  const set = normalizeRevisionDays(days);
  for (let offset = 0; offset < 7; offset++) {
    if (set.includes(addDays(from, offset).getDay())) {
      return offset;
    }
  }
  return 0;
}

/**
 * Weekday (0=Sunday..6=Saturday) of the next revision day strictly AFTER
 * [from] — used to say "your next werd is on <weekday>".
 */
export function nextRevisionWeekday(
  days: readonly number[] | null | undefined,
  from: Date = new Date(),
): number {
  const set = normalizeRevisionDays(days);
  for (let offset = 1; offset <= 7; offset++) {
    const day = addDays(from, offset).getDay();
    if (set.includes(day)) {
      return day;
    }
  }
  return from.getDay();
}

/**
 * How many calendar days it takes to finish [werdCount] werds when one werd
 * is revised on each revision day, counting from [from] (inclusive). When
 * today's werd is already done, pass [todayDone] so counting starts tomorrow.
 */
export function calendarDaysToFinish(
  werdCount: number,
  days: readonly number[] | null | undefined,
  from: Date = new Date(),
  todayDone = false,
): number {
  if (werdCount <= 0) {
    return 0;
  }
  const set = normalizeRevisionDays(days);
  let remaining = werdCount;
  let offset = todayDone ? 1 : 0;
  // 7 days per week is the slowest case of one revision day; the loop always
  // terminates because `set` is never empty.
  for (;;) {
    if (set.includes(addDays(from, offset).getDay())) {
      remaining--;
      if (remaining === 0) {
        return offset + 1;
      }
    }
    offset++;
  }
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
