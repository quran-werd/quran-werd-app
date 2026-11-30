import {useCallback} from 'react';
import {useTranslation} from 'react-i18next';
import {useAppSelector} from '../../../store/hooks';
import {
  selectRevisionSessionCurrent,
  selectRevisionSessionNext,
  selectRevisionSessionPlanStatus,
  selectRevisionSessionRevisionDays,
} from '../../../features/RevisionSession/revisionSessionSlice';
import {
  getJuzNumber,
  getJuzOrdinalWord,
  getPageForVerse,
  toArabicNumerals,
} from '../../../content';
import {
  isRevisionDay,
  nextRevisionWeekday,
} from '../../../utils/revisionDays.utils';

export function useTodayWerdSummary() {
  const {t, i18n} = useTranslation();
  const current = useAppSelector(selectRevisionSessionCurrent);
  const nextWerd = useAppSelector(selectRevisionSessionNext);
  const planStatus = useAppSelector(selectRevisionSessionPlanStatus);
  const revisionDays = useAppSelector(selectRevisionSessionRevisionDays);

  const werd = current?.werd ?? null;
  const isCompleted = current?.isCompleted ?? false;
  const isFinished = planStatus === 'finished' && current !== null;
  const isPlanComplete = planStatus === 'finished' && current === null;

  // On a day that isn't one of the user's revision days the werd waits for
  // the next revision day (revising anyway stays possible).
  const isRestDay =
    werd !== null &&
    !isCompleted &&
    !isFinished &&
    !isRevisionDay(revisionDays);
  const nextRevisionDayName = isRestDay
    ? (t('plan.weekdays', {returnObjects: true}) as string[])[
        nextRevisionWeekday(revisionDays)
      ]
    : '';

  const ayahCount = werd ? werd.range.to - werd.range.from + 1 : 0;
  const juzNumber = werd ? getJuzNumber(werd.surah, werd.range.from) : 0;
  const juzOrdinal = getJuzOrdinalWord(juzNumber);
  const pageNumber = werd ? getPageForVerse(werd.surah, werd.range.from) : 0;

  const formatNumber = useCallback(
    (num: number) =>
      i18n.language === 'ar' ? toArabicNumerals(num) : String(num),
    [i18n.language],
  );

  return {
    werd,
    isCompleted,
    isFinished,
    isPlanComplete,
    isRestDay,
    nextRevisionDayName,
    ayahCount,
    juzNumber,
    juzOrdinal,
    pageNumber,
    nextWerd,
    formatNumber,
  };
}
