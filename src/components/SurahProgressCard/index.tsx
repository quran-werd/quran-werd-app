import React, {useCallback, useMemo, useState} from 'react';
import {View, Pressable, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {LinearGradient} from 'expo-linear-gradient';
import Typography from '../shared/Typography';
import RangeCard from '../shared/RangeCard';
import AnimatedChevron from '../shared/icons/AnimatedChevron';
import ExpandableSection from '../shared/ExpandableSection';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {shadows} from '../../styles/shadows';
import {MemorizationVerseRange} from '../../types/memorization.types';
import SurahNumber from './components/SurahNumber';
import {SURAHS_INFO, toArabicNumerals} from '../../content';
import {
  getMemorizedPercentageFromRanges,
  getMemorizedVersesCountFromRanges,
} from '../../utils/helpers.utils';
import {SURAH_CARD_TOGGLE_MS} from '../../utils/expandableHeight.utils';

interface SurahProgressCardProps {
  ranges: MemorizationVerseRange[];
  surahNumber: number;
  onDeleteRange?: (range: MemorizationVerseRange) => void;
  isDeleting?: boolean;
  deletingRange?: MemorizationVerseRange | null;
}

export default function SurahProgressCard({
  surahNumber,
  ranges,
  onDeleteRange,
  isDeleting = false,
  deletingRange = null,
}: SurahProgressCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const {t} = useTranslation();

  const progressPercentage = useMemo(
    () => getMemorizedPercentageFromRanges(surahNumber, ranges),
    [surahNumber, ranges],
  );

  const memorizedVersesCount = useMemo(
    () => getMemorizedVersesCountFromRanges(ranges),
    [ranges],
  );

  const surahInfo = useMemo(() => SURAHS_INFO[surahNumber - 1], [surahNumber]);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const isThisRange = (range: MemorizationVerseRange) =>
    !!deletingRange &&
    deletingRange.from === range.from &&
    deletingRange.to === range.to;

  return (
    <View
      style={[
        styles.container,
        {
          borderColor: isExpanded
            ? colors.goldBorderStrong
            : 'rgba(196,154,60,0.14)',
        },
        isExpanded ? shadows.surahCardExpanded : shadows.surahCardDefault,
      ]}>
      <LinearGradient
        colors={[colors.elevatedCard, colors.card]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={StyleSheet.absoluteFillObject}
      />
      <LinearGradient
        colors={['transparent', 'rgba(196,154,60,0.25)', 'transparent']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={styles.hairline}
      />
      <Pressable style={styles.header} onPress={toggleExpanded}>
        <SurahNumber surahNumber={surahNumber} />
        <View style={styles.surahInfo}>
          <Typography
            variant="body"
            family="amiriBold"
            style={styles.surahName}>
            {surahInfo.arabic}
          </Typography>
          <Typography family="cairo" style={styles.surahMeta}>
            {t('memorization.surah.verseCount', {
              memorized: toArabicNumerals(memorizedVersesCount),
              total: toArabicNumerals(surahInfo.aya),
            })}
          </Typography>
        </View>
        <AnimatedChevron
          expanded={isExpanded}
          duration={SURAH_CARD_TOGGLE_MS}
        />
      </Pressable>

      <View style={styles.progressTrack}>
        <LinearGradient
          colors={
            progressPercentage >= 90
              ? [colors.primary, '#D4B86A']
              : ['rgba(196,154,60,0.45)', 'rgba(196,154,60,0.75)']
          }
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={[
            styles.progressFill,
            {width: `${Math.min(progressPercentage, 100)}%`},
          ]}
        />
      </View>

      <ExpandableSection expanded={isExpanded && ranges.length > 0}>
        {ranges.length > 0 ? (
          <View style={styles.expandedContent}>
            <View style={styles.expandedDivider} />
            {ranges.map(range => (
              <RangeCard
                key={`${range.from}-${range.to}`}
                surahNumber={surahNumber}
                startVerse={range.from}
                endVerse={range.to}
                onDelete={
                  onDeleteRange ? () => onDeleteRange(range) : undefined
                }
                deleteLoading={isDeleting && isThisRange(range)}
                deleteDisabled={isDeleting}
              />
            ))}
          </View>
        ) : null}
      </ExpandableSection>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    // Solid base under the gradient: on Android the elevation shadow shows
    // through a background-less view as a black box until the gradient paints.
    backgroundColor: colors.card,
    marginBottom: 12,
  },
  hairline: {
    height: 1,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  surahInfo: {flex: 1},
  surahName: {
    color: colors.foreground,
  },
  surahMeta: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  progressTrack: {
    height: 3,
    borderRadius: radius.full,
    backgroundColor: 'rgba(196,154,60,0.1)',
    marginHorizontal: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  expandedContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  expandedDivider: {
    height: 1,
    backgroundColor: colors.goldBorderFaint,
    marginBottom: 4,
  },
});
