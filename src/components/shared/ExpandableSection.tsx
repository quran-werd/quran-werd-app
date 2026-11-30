import React, {useCallback, useEffect, useState} from 'react';
import {LayoutChangeEvent, StyleSheet, View} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  SURAH_CARD_TOGGLE_MS,
  shouldCommitMeasuredHeight,
} from '../../utils/expandableHeight.utils';

export const EXPAND_EASING = Easing.inOut(Easing.cubic);

interface ExpandableSectionProps {
  expanded: boolean;
  children: React.ReactNode;
  duration?: number;
}

/**
 * Height-animated collapsible body shared by the plan werd cards and the
 * My Memorizations surah cards.
 *
 * - The content is laid out absolutely inside a clipped box, so it always has
 *   its natural height and we can measure it while the box is still closed.
 * - The box height is `progress × measured height`, driven by one timing on
 *   the UI thread. Expanding and collapsing use the same curve and duration,
 *   and a late measurement (first open) only rescales the same animation
 *   instead of starting a second one.
 * - Content is mounted on the first open and kept afterwards, so reopening
 *   doesn't refetch or remeasure.
 * - The content fades with the same progress so the clip edge never reveals
 *   half-drawn rows.
 */
export default function ExpandableSection({
  expanded,
  children,
  duration = SURAH_CARD_TOGGLE_MS,
}: ExpandableSectionProps) {
  const [mounted, setMounted] = useState(expanded);
  const progress = useSharedValue(expanded ? 1 : 0);
  const measured = useSharedValue(0);

  useEffect(() => {
    if (expanded) {
      setMounted(true);
    }
    progress.value = withTiming(expanded ? 1 : 0, {
      duration,
      easing: EXPAND_EASING,
    });
  }, [expanded, duration, progress]);

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const next = event.nativeEvent.layout.height;
      if (shouldCommitMeasuredHeight(measured.value, next)) {
        measured.value = next;
      }
    },
    [measured],
  );

  const boxStyle = useAnimatedStyle(() => ({
    height: measured.value * progress.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5, 1], [0, 0.6, 1]),
  }));

  return (
    <Animated.View
      style={[styles.box, boxStyle]}
      pointerEvents={expanded ? 'auto' : 'none'}
      accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}>
      {mounted ? (
        <Animated.View style={[styles.content, contentStyle]}>
          <View onLayout={onLayout}>{children}</View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
  },
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
