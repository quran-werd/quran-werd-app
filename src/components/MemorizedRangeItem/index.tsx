import React from 'react';
import RangeCard from '../shared/RangeCard';
import {MemorizedRange} from '../../types/memorization.types';

interface MemorizedRangeItemProps {
  range: MemorizedRange;
  surahNumber: number;
  onDelete?: () => void;
  showDeleteButton?: boolean;
  showSurahTitle?: boolean;
  deleteLoading?: boolean;
  deleteDisabled?: boolean;
}

/** @deprecated Use RangeCard directly. Kept as a thin adapter. */
export default function MemorizedRangeItem({
  range,
  surahNumber,
  onDelete,
  showDeleteButton = false,
  showSurahTitle = false,
  deleteLoading,
  deleteDisabled,
}: MemorizedRangeItemProps) {
  return (
    <RangeCard
      surahNumber={surahNumber}
      startVerse={range.startVerse}
      endVerse={range.endVerse}
      startText={range.startText || undefined}
      endText={range.endText || undefined}
      showSurahTitle={showSurahTitle}
      onDelete={showDeleteButton ? onDelete : undefined}
      deleteLoading={deleteLoading}
      deleteDisabled={deleteDisabled}
    />
  );
}
