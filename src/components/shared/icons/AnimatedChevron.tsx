import React, {useEffect} from 'react';
import Svg, {Path} from 'react-native-svg';
import Animated, {
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import {colors} from '../../../styles/colors';
import {SURAH_CARD_TOGGLE_MS} from '../../../utils/expandableHeight.utils';

interface AnimatedChevronProps {
  expanded: boolean;
  size?: number;
  color?: string;
  duration?: number;
}

export default function AnimatedChevron({
  expanded,
  size = 16,
  color = colors.mutedForeground,
  duration = SURAH_CARD_TOGGLE_MS,
}: AnimatedChevronProps) {
  const rotation = useSharedValue(expanded ? 180 : 0);

  useEffect(() => {
    rotation.value = withTiming(expanded ? 180 : 0, {
      duration,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [expanded, duration, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{rotate: `${rotation.value}deg`}],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 9l6 6 6-6"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
