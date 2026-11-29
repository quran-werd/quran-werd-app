import React, {useCallback, useMemo, useRef, useState} from 'react';
import {View, Pressable, StyleSheet, LayoutChangeEvent} from 'react-native';
import {useTranslation} from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {LinearGradient} from 'expo-linear-gradient';
import Typography from '../shared/Typography';
import RangeCard from '../shared/RangeCard';
import AnimatedChevron from '../shared/icons/AnimatedChevron';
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
import {
  SURAH_CARD_TOGGLE_MS,
  shouldCommitMeasuredHeight,
  targetExpandHeight,
} from '../../utils/expandableHeight.utils';

const TOGGLE_ANIM = {
  duration: SURAH_CARD_TOGGLE_MS,
  easing: Easing.inOut(Easing.cubic),
};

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
  const [contentMounted, setContentMounted] = useState(false);
  const measuredHeightRef = useRef(0);
  const height = useSharedValue(0);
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

  const animateTo = useCallback((expanded: boolean, measured: number) => {
    height.value = withTiming(
      targetExpandHeight(expanded, measured),
      TOGGLE_ANIM,
    );
  }, [height]);

  const onContentLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const next = event.nativeEvent.layout.height;
      if (!shouldCommitMeasuredHeight(measuredHeightRef.current, next)) {
        return;
      }
      measuredHeightRef.current = next;
      if (isExpanded) {
        animateTo(true, next);
      }
    },
    [animateTo, isExpanded],
  );

  const toggleExpanded = useCallback(() => {
    const next = !isExpanded;
    if (next) {
      setContentMounted(true);
    }
    setIsExpanded(next);
    animateTo(next, measuredHeightRef.current);
  }, [animateTo, isExpanded]);

  const expanderStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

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

      <Animated.View
        style={[styles.expander, expanderStyle]}
        pointerEvents={isExpanded ? 'auto' : 'none'}>
        {contentMounted && ranges.length > 0 ? (
          <View style={styles.expandedContent} onLayout={onContentLayout}>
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
      </Animated.View>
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
  expander: {
    overflow: 'hidden',
  },
  expandedContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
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
