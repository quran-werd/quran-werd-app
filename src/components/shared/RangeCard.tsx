import React, {useEffect, useState} from 'react';
import {View, Pressable, StyleSheet, ActivityIndicator} from 'react-native';
import {useTranslation} from 'react-i18next';
import Svg, {Path} from 'react-native-svg';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {getSurahNameArabic} from '../../content';
import {formatCount} from '../../utils/count.utils';
import {fetchAyahByKey} from '../../services/clients/quranCdnClient';
import Typography from './Typography';
import VerseRangeRow from './VerseRangeRow';

export interface RangeCardProps {
  surahNumber: number;
  startVerse: number;
  endVerse: number;
  /** Preloaded preview text (already without the ayah-end number). */
  startText?: string | null;
  endText?: string | null;
  /** Show the surah name at the top of the card (selection sheet). */
  showSurahTitle?: boolean;
  /** Footer with the ayah count. Defaults to true. Hidden in the plan preview. */
  showFooter?: boolean;
  onDelete?: () => void;
  /** Spinner on this card's delete button (the range pending confirmation). */
  deleteLoading?: boolean;
  /** Disable delete (e.g. while another range is being deleted). */
  deleteDisabled?: boolean;
}

function TrashIcon() {
  return (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0-.8 12.1a2 2 0 0 1-2 1.9H9.8a2 2 0 0 1-2-1.9L7 7"
        stroke={colors.destructive}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Ayah preview text is fetched per verse from the Quran CDN. Cache it (and
// share in-flight requests) so reopening a card, or the same verse in another
// card, shows its text at once instead of popping in after the expand.
const ayahPreviewCache = new Map<string, Promise<string | null>>();

function loadAyahPreview(surahNumber: number, verseNumber: number) {
  const key = `${surahNumber}:${verseNumber}`;
  let pending = ayahPreviewCache.get(key);
  if (!pending) {
    pending = fetchAyahByKey(surahNumber, verseNumber).catch(() => {
      ayahPreviewCache.delete(key);
      return null;
    });
    ayahPreviewCache.set(key, pending);
  }
  return pending;
}

function useAyahPreview(
  surahNumber: number,
  verseNumber: number,
  preloaded: string | null | undefined,
  enabled: boolean,
) {
  const [text, setText] = useState<string | null>(preloaded ?? null);

  useEffect(() => {
    if (!enabled) {
      setText(null);
      return;
    }
    if (preloaded) {
      setText(preloaded);
      return;
    }
    let cancelled = false;
    loadAyahPreview(surahNumber, verseNumber).then(value => {
      if (!cancelled) {
        setText(value);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [surahNumber, verseNumber, preloaded, enabled]);

  return text;
}

/**
 * Shared memorization range card: the same chrome and VerseRangeRow preview
 * in My Memorizations, the «نطاقات الحفظ» sheet, and the plan Werd preview.
 */
export default function RangeCard({
  surahNumber,
  startVerse,
  endVerse,
  startText,
  endText,
  showSurahTitle = false,
  showFooter = true,
  onDelete,
  deleteLoading = false,
  deleteDisabled = false,
}: RangeCardProps) {
  const {t} = useTranslation();
  const hasRange = startVerse !== endVerse;
  const startPreview = useAyahPreview(
    surahNumber,
    startVerse,
    startText,
    true,
  );
  const endPreview = useAyahPreview(
    surahNumber,
    endVerse,
    endText,
    hasRange,
  );
  const deleteInactive = deleteLoading || deleteDisabled;

  return (
    <View style={styles.container}>
      <View style={styles.body}>
        {showSurahTitle ? (
          <Typography family="amiriBold" style={styles.surahTitle}>
            {t('memorization.rangeCard.surahTitle', {
              surah: getSurahNameArabic(surahNumber),
            })}
          </Typography>
        ) : null}
        <VerseRangeRow
          verseNumber={startVerse}
          tone={hasRange ? 'from' : 'single'}
          text={startPreview}
        />
        {hasRange ? (
          <VerseRangeRow
            verseNumber={endVerse}
            tone="to"
            text={endPreview}
          />
        ) : null}
      </View>
      {showFooter ? (
        <View style={styles.footer}>
          <Typography family="cairo" style={styles.verseCountLabel}>
            {formatCount(t, 'verses', endVerse - startVerse + 1)}
          </Typography>
          {onDelete ? (
            <Pressable
              style={[styles.deleteButton, deleteInactive && styles.deleteButtonDisabled]}
              onPress={onDelete}
              disabled={deleteInactive}
              accessibilityState={{disabled: deleteInactive, busy: deleteLoading}}>
              {deleteLoading ? (
                <ActivityIndicator size="small" color={colors.destructive} />
              ) : (
                <TrashIcon />
              )}
              <Typography family="cairo" style={styles.deleteLabel}>
                {t('common.delete')}
              </Typography>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md,
    backgroundColor: colors.insetSubCard,
    borderWidth: 1,
    borderColor: colors.goldBorderSubtle,
    overflow: 'hidden',
  },
  body: {
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  surahTitle: {
    fontSize: 16,
    color: colors.primary,
    marginBottom: 0,
  },
  footer: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colors.goldBorderFaint,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verseCountLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.xxs,
    backgroundColor: colors.deleteButtonBg,
    borderWidth: 1,
    borderColor: colors.deleteButtonBorder,
    minHeight: 24,
  },
  deleteButtonDisabled: {
    opacity: 0.6,
  },
  deleteLabel: {
    color: colors.destructive,
    fontSize: 11,
  },
});
