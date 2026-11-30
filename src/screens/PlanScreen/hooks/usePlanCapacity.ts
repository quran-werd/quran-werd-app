import {useEffect, useMemo, useState} from 'react';
import {useAppDispatch, useAppSelector} from '../../../store/hooks';
import {updateCapacity} from '../../../features/RevisionPlan/revisionPlanAction';
import {
  clearPlanSaveError,
  selectRevisionPlan,
  selectRevisionPlanSaveError,
  selectRevisionPlanSaving,
} from '../../../features/RevisionPlan/revisionPlanSlice';
import {toArabicNumerals, toWesternDigits} from '../../../content';
import {normalizeRevisionDays} from '../../../utils/revisionDays.utils';

export const DEFAULT_CAPACITY = 20;

/**
 * The number field is ALWAYS pages per revision day. The selected days only
 * say which weekdays the user revises; they never change the page count
 * (2 pages + 3 days = 2 pages on each of those 3 days).
 */
export function usePlanCapacity({
  initialDaysOpen = false,
}: {initialDaysOpen?: boolean} = {}) {
  const dispatch = useAppDispatch();
  const plan = useAppSelector(selectRevisionPlan);
  const error = useAppSelector(selectRevisionPlanSaveError);
  const isSaving = useAppSelector(selectRevisionPlanSaving);

  const [capacity, setCapacity] = useState(String(DEFAULT_CAPACITY));
  const [justSaved, setJustSaved] = useState(false);
  const [daysOpen, setDaysOpen] = useState(initialDaysOpen);
  const [activeDays, setActiveDays] = useState<Set<number>>(
    () => new Set(normalizeRevisionDays(plan?.revisionDays)),
  );

  useEffect(() => {
    if (plan?.dailyCapacity) {
      setCapacity(String(plan.dailyCapacity));
    }
  }, [plan?.dailyCapacity]);

  // Follow the saved plan's days (loaded after mount, or changed elsewhere).
  const savedDaysKey = normalizeRevisionDays(plan?.revisionDays).join(',');
  useEffect(() => {
    setActiveDays(new Set(savedDaysKey.split(',').map(Number)));
  }, [savedDaysKey]);

  // The "done" confirmation is transient; revert to the update button.
  useEffect(() => {
    if (!justSaved) {
      return;
    }
    const timer = setTimeout(() => setJustSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [justSaved]);

  const pagesPerDay = parseInt(capacity, 10) || 0;
  const displayValue = pagesPerDay;
  const weeklyPages = pagesPerDay * activeDays.size;

  const handleCapacityChange = (text: string) => {
    // The field shows Arabic digits, so typed text may mix both systems.
    const value = toWesternDigits(text).replace(/[^0-9]/g, '');
    setJustSaved(false);
    setCapacity(value);
  };

  const dismissError = () => {
    dispatch(clearPlanSaveError());
  };

  const handleUpdateCapacity = async () => {
    if (isSaving) {
      return;
    }
    const value = parseInt(capacity, 10);
    if (value > 0) {
      setJustSaved(false);
      try {
        await dispatch(
          updateCapacity({
            dailyCapacity: value,
            revisionDays: Array.from(activeDays).sort((a, b) => a - b),
          }),
        ).unwrap();
        setJustSaved(true);
      } catch {
        // error surfaced via selectRevisionPlanSaveError (shown in the card)
      }
    }
  };

  const toggleDays = () => {
    setDaysOpen(prev => !prev);
  };

  const toggleDay = (dayIndex: number) => {
    setJustSaved(false);
    setActiveDays(prev => {
      const next = new Set(prev);
      if (next.has(dayIndex)) {
        next.delete(dayIndex);
      } else {
        next.add(dayIndex);
      }
      return next.size > 0 ? next : prev;
    });
  };

  const weeklyLabel = useMemo(
    () => toArabicNumerals(weeklyPages),
    [weeklyPages],
  );

  return {
    daysOpen,
    toggleDays,
    activeDays,
    toggleDay,
    displayValue,
    pagesPerDay,
    justSaved,
    error,
    isSaving,
    dismissError,
    weeklyPages,
    weeklyLabel,
    handleCapacityChange,
    handleUpdateCapacity,
  };
}
