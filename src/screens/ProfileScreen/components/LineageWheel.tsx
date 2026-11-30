import React, {useCallback, useEffect, useRef} from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {fontFamilies} from '../../../styles/typography';
import {LINEAGES, type Lineage} from '../../../utils/userName.utils';

// Height of the selection box. Matches the name inputs, so the chosen option
// sits in a box the same size as the fields on either side.
export const WHEEL_ITEM_HEIGHT = 46;
// Distance between options (and the snap interval). Smaller than the box so
// the other option shows, whole but faded, just outside it.
const ROW_HEIGHT = 34;
// Room above and below the box for that neighbour.
const PEEK = 24;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT + PEEK * 2;
const CONTENT_PADDING = (WHEEL_HEIGHT - ROW_HEIGHT) / 2;

interface LineageWheelProps {
  value: Lineage;
  onChange: (value: Lineage) => void;
  disabled?: boolean;
}

/**
 * Wheel-style vertical picker for «بن» / «بنت». The options scroll through a
 * fixed gold-edged selection box, snapping to one option; the option in the
 * box is bright and full size, the other fades and shrinks with distance.
 * Tapping an option scrolls to it too.
 */
export default function LineageWheel({
  value,
  onChange,
  disabled = false,
}: LineageWheelProps) {
  const {t, i18n} = useTranslation();
  const scrollRef = useRef<ScrollViewHandle>(null);
  const scrollY = useRef(
    new Animated.Value(LINEAGES.indexOf(value) * ROW_HEIGHT),
  ).current;
  const settledIndex = useRef(LINEAGES.indexOf(value));

  const scrollToIndex = useCallback((index: number, animated: boolean) => {
    scrollRef.current?.scrollTo({y: index * ROW_HEIGHT, animated});
  }, []);

  // Follow outside changes (e.g. the saved value arriving).
  useEffect(() => {
    const index = LINEAGES.indexOf(value);
    if (index !== settledIndex.current) {
      settledIndex.current = index;
      scrollToIndex(index, true);
    }
  }, [value, scrollToIndex]);

  const settle = useCallback(
    (offsetY: number) => {
      const index = Math.max(
        0,
        Math.min(LINEAGES.length - 1, Math.round(offsetY / ROW_HEIGHT)),
      );
      // Snap exactly onto the option (a slow drag can stop between two).
      if (Math.abs(offsetY - index * ROW_HEIGHT) > 0.5) {
        scrollToIndex(index, true);
      }
      if (index !== settledIndex.current) {
        settledIndex.current = index;
        onChange(LINEAGES[index]);
      }
    },
    [onChange, scrollToIndex],
  );

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    settle(event.nativeEvent.contentOffset.y);
  // A drag released without a fling never sends momentum events.
  const onDragEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocity = event.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocity) < 0.05) {
      settle(event.nativeEvent.contentOffset.y);
    }
  };

  const wide = i18n.language !== 'ar';

  return (
    <View
      style={[styles.wheel, wide && styles.wheelWide]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('profile.lineageLabel')}
      accessibilityValue={{text: t(`profile.lineage.${value}`)}}
      accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
      onAccessibilityAction={event => {
        const step = event.nativeEvent.actionName === 'increment' ? 1 : -1;
        const next = LINEAGES.indexOf(value) + step;
        if (next >= 0 && next < LINEAGES.length) {
          scrollToIndex(next, true);
          settledIndex.current = next;
          onChange(LINEAGES[next]);
        }
      }}>
      {/* The fixed selection box, drawn under the scrolling options. */}
      <View pointerEvents="none" style={styles.selectionBox} />
      <Animated.ScrollView
        ref={scrollRef as never}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={styles.content}
        contentOffset={{x: 0, y: LINEAGES.indexOf(value) * ROW_HEIGHT}}
        onLayout={() => scrollToIndex(settledIndex.current, false)}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        scrollEnabled={!disabled}
        snapToInterval={ROW_HEIGHT}
        decelerationRate="fast"
        overScrollMode="never"
        bounces={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{nativeEvent: {contentOffset: {y: scrollY}}}],
          {useNativeDriver: true},
        )}
        onMomentumScrollEnd={onMomentumEnd}
        onScrollEndDrag={onDragEnd}>
        {LINEAGES.map((lineage, index) => {
          const center = index * ROW_HEIGHT;
          const range = [center - ROW_HEIGHT, center, center + ROW_HEIGHT];
          const opacity = scrollY.interpolate({
            inputRange: range,
            outputRange: [0.4, 1, 0.4],
            extrapolate: 'clamp',
          });
          const scale = scrollY.interpolate({
            inputRange: range,
            outputRange: [0.78, 1, 0.78],
            extrapolate: 'clamp',
          });
          return (
            <Pressable
              key={lineage}
              disabled={disabled}
              onPress={() => {
                scrollToIndex(index, true);
                if (index !== settledIndex.current) {
                  settledIndex.current = index;
                  onChange(lineage);
                }
              }}
              style={styles.item}>
              <Animated.Text
                style={[
                  styles.itemText,
                  wide && styles.itemTextWide,
                  {opacity, transform: [{scale}]},
                ]}>
                {t(`profile.lineage.${lineage}`)}
              </Animated.Text>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

type ScrollViewHandle = {
  scrollTo: (options: {y: number; animated?: boolean}) => void;
};

const styles = StyleSheet.create({
  wheel: {
    width: 62,
    height: WHEEL_HEIGHT,
    justifyContent: 'center',
  },
  wheelWide: {
    width: 96,
  },
  selectionBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: PEEK,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(196,154,60,0.45)',
    backgroundColor: 'rgba(196,154,60,0.1)',
  },
  content: {
    paddingVertical: CONTENT_PADDING,
  },
  item: {
    height: ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    fontFamily: fontFamilies.cairo.bold,
    fontSize: 16,
    lineHeight: 26,
    color: colors.primary,
    includeFontPadding: false,
  },
  itemTextWide: {
    fontSize: 13,
  },
});
