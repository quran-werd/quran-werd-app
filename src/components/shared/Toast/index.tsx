import React, {useEffect} from 'react';
import {View, StyleSheet} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, {Path} from 'react-native-svg';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {cairoOpticalOffsetY} from '../../../utils/cairoOptical.utils';
import Typography from '../Typography';

interface ToastProps {
  visible: boolean;
  variant: 'pending' | 'merge';
  title: string;
  subtitle?: string;
}

const TITLE_FONT_SIZE = 13;
const TITLE_LINE_HEIGHT = 20;

// Brown dot with a soft ring that keeps pulsing while the app waits for the
// user to tap the end of the range.
function PendingIcon() {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, {duration: 1200, easing: Easing.out(Easing.quad)}),
      -1,
      false,
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.25 * (1 - pulse.value),
    transform: [{scale: 1 + pulse.value * 0.35}],
  }));

  return (
    <View style={styles.icon}>
      <Animated.View style={[styles.pulseRing, ringStyle]} />
      <View style={styles.pendingDot} />
    </View>
  );
}

function MergeIcon() {
  return (
    <View style={[styles.icon, styles.mergeIcon]}>
      <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <Path
          d="M3.5 8.5l3 3 6-7"
          stroke={colors.white}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

// Compact light pill for range selection (pending end / merged), shown in the
// bottom toolbar in place of the "show selection" button.
export default function Toast({visible, variant, title, subtitle}: ToastProps) {
  const isPending = variant === 'pending';

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(22).stiffness(280)}
      exiting={FadeOutDown.duration(180)}
      pointerEvents="none"
      style={[styles.pill, isPending ? styles.pillPending : styles.pillMerge]}>
      {isPending ? <PendingIcon /> : <MergeIcon />}
      <View>
        <Typography
          family="cairo"
          weight="bold"
          style={[
            styles.title,
            isPending ? styles.titlePending : styles.titleMerge,
          ]}>
          {title}
        </Typography>
        {subtitle ? (
          <Typography family="cairo" color="muted" style={styles.subtitle}>
            {subtitle}
          </Typography>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingStart: 8,
    paddingEnd: 14,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillPending: {
    backgroundColor: colors.rangeBannerPendingBg,
    borderColor: colors.rangeBannerPendingBorder,
  },
  pillMerge: {
    backgroundColor: colors.rangeBannerMergeBg,
    borderColor: colors.rangeBannerMergeBorder,
  },
  icon: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.rangeBannerPendingDot,
  },
  pendingDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.rangeBannerPendingDot,
  },
  mergeIcon: {
    borderRadius: radius.full,
    backgroundColor: colors.rangeBannerMergeIcon,
  },
  title: {
    fontSize: TITLE_FONT_SIZE,
    lineHeight: TITLE_LINE_HEIGHT,
    // Cairo letter bodies sit low in their line box; lift them onto the
    // pill's centre so text and icon line up.
    transform: [
      {translateY: cairoOpticalOffsetY(TITLE_FONT_SIZE, TITLE_LINE_HEIGHT)},
    ],
  },
  titlePending: {
    color: colors.rangeBannerPendingText,
  },
  titleMerge: {
    color: colors.rangeBannerMergeText,
  },
  subtitle: {
    fontSize: 11,
  },
});
