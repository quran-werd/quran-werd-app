import {
  ALL_REVISION_DAYS,
  calendarDaysToFinish,
  daysUntilNextRevisionDay,
  isRevisionDay,
  nextRevisionWeekday,
  normalizeRevisionDays,
} from '../src/utils/revisionDays.utils';

// 2026-11-29 is a Sunday (getDay() === 0).
const sunday = new Date(2026, 10, 29);
const monday = new Date(2026, 10, 30);
const saturday = new Date(2026, 10, 28);

describe('normalizeRevisionDays', () => {
  it('treats a missing/empty value (plans saved before this feature) as every day', () => {
    expect(normalizeRevisionDays(undefined)).toEqual([...ALL_REVISION_DAYS]);
    expect(normalizeRevisionDays(null)).toEqual([...ALL_REVISION_DAYS]);
    expect(normalizeRevisionDays([])).toEqual([...ALL_REVISION_DAYS]);
  });

  it('sorts, de-duplicates and drops invalid weekdays', () => {
    expect(normalizeRevisionDays([5, 1, 5, 9, -1])).toEqual([1, 5]);
  });
});

describe('isRevisionDay', () => {
  it('is true only on selected weekdays', () => {
    expect(isRevisionDay([6, 0, 1], saturday)).toBe(true);
    expect(isRevisionDay([6, 0, 1], sunday)).toBe(true);
    expect(isRevisionDay([6, 0, 1], new Date(2026, 11, 1))).toBe(false); // Tuesday
  });

  it('is true every day for legacy plans', () => {
    expect(isRevisionDay(undefined, new Date(2026, 11, 1))).toBe(true);
  });
});

describe('daysUntilNextRevisionDay / nextRevisionWeekday', () => {
  it('is 0 on a revision day and counts forward otherwise', () => {
    expect(daysUntilNextRevisionDay([0], sunday)).toBe(0);
    expect(daysUntilNextRevisionDay([0], monday)).toBe(6);
  });

  it('finds the next revision weekday strictly after today', () => {
    expect(nextRevisionWeekday([1, 3], monday)).toBe(3);
    expect(nextRevisionWeekday([1, 3], new Date(2026, 11, 2))).toBe(1); // Wed -> next Mon
    expect(nextRevisionWeekday([1], monday)).toBe(1); // only one day: a week later
  });
});

describe('calendarDaysToFinish', () => {
  it('equals the werd count when revising every day', () => {
    expect(calendarDaysToFinish(10, undefined, sunday)).toBe(10);
  });

  it('stretches over calendar days when only some weekdays are revised', () => {
    // Sun/Mon/Tue revision days, starting Sunday: werds on days 1,2,3 then 8,9,10...
    expect(calendarDaysToFinish(3, [0, 1, 2], sunday)).toBe(3);
    expect(calendarDaysToFinish(4, [0, 1, 2], sunday)).toBe(8);
    expect(calendarDaysToFinish(6, [0, 1, 2], sunday)).toBe(10);
  });

  it('starts counting from tomorrow when today is already done', () => {
    expect(calendarDaysToFinish(1, undefined, sunday, true)).toBe(2);
  });

  it('is 0 when nothing is left', () => {
    expect(calendarDaysToFinish(0, [1], sunday)).toBe(0);
  });
});
