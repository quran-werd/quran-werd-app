import React, {useEffect} from 'react';
import {
  I18nManager,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  WithTimingConfig,
} from 'react-native-reanimated';
import {LinearGradient} from 'expo-linear-gradient';
import {useTranslation} from 'react-i18next';
import BrandMark from '../../components/shared/BrandMark';
import Typography from '../../components/shared/Typography';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {fontFamilies, getLineHeight} from '../../styles/typography';
import LoadingDots from './components/LoadingDots';
import SplashBackdrop from './components/SplashBackdrop';
import {LOGIN_BRAND_MARK_TOP} from './splashHandoff';

const WORDMARK = 'وِرد';

const WORDMARK_SIZE = 56;
const WORDMARK_LINE_HEIGHT = getLineHeight(WORDMARK_SIZE, 'reemKufiBold');
const WORDMARK_BLEED = (WORDMARK_LINE_HEIGHT - WORDMARK_SIZE) / 2;
// Gap between the wordmark's full line box and the gold underline. In Reem Kufi
// Bold the kasra under the و reaches 0.43em below the baseline, about 1px above
// the bottom of the 1.6x line box, so 14px here leaves ~15px of clear space
// (WordmarkHero uses the same rule at 42px). The underline must sit below the
// whole line box, not inside its bottom bleed, or it hits the kasra.
const UNDERLINE_GAP = 14;
// The old layout pulled the underline up into the line box (-BLEED + 10px).
// Hand that extra height back below the text group so the centred stack, and
// with it the logo and wordmark positions, stays exactly where it was.
const UNDERLINE_SHIFT = WORDMARK_BLEED + UNDERLINE_GAP - 10;
const GOLD_CLEAR = 'rgba(196,154,60,0)';

// Tagline: two Cairo pieces with a small drawn gold diamond between them
// (echoing the emblem's geometry) instead of a "•" glyph, which sits on the
// font's own bullet height rather than the middle of the Arabic letters.
const TAGLINE_SIZE = 14;
const TAGLINE_LINE_HEIGHT = 27;
// Cairo (per em): ascent 1.303, descent 0.571. Android rounds them up to whole
// pixels and RN's line-height span splits any leftover leading evenly, so this
// is where the baseline lands inside the 27px line box (19px at 14px).
const TAGLINE_ASCENT = Math.ceil(1.303 * TAGLINE_SIZE);
const TAGLINE_DESCENT = Math.ceil(0.571 * TAGLINE_SIZE);
const TAGLINE_BASELINE =
  TAGLINE_ASCENT +
  Math.ceil((TAGLINE_LINE_HEIGHT - TAGLINE_ASCENT - TAGLINE_DESCENT) / 2);
// Cairo's Arabic letter bodies (and its Latin x-height) are 0.5em tall, so
// their visual middle is 0.25em above the baseline.
const TAGLINE_VISUAL_MIDDLE = TAGLINE_BASELINE - 0.25 * TAGLINE_SIZE;
const DIAMOND_SIZE = 5;
const DIAMOND_GAP = 10;
// Keeps the phrases off the screen edges. On a 320dp screen each side then
// has (320 - 2*16 - 25) / 2 = 131.5dp: the Arabic phrases need 91 and 63dp;
// the longer English one shrinks slightly to fit instead of wrapping.
const TAGLINE_EDGE_PADDING = 16;

const EASE_OUT_QUINT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const EASE_OUT = Easing.bezier(0, 0, 0.58, 1);
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);

function useEntrance(
  delay: number,
  duration: number,
  easing: WithTimingConfig['easing'],
) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, {duration, easing}));
  }, [delay, duration, easing, progress]);

  return progress;
}

function useFadeOut(exitProgress: SharedValue<number>) {
  return useAnimatedStyle(() => ({opacity: 1 - exitProgress.value}));
}

interface SplashScreenProps {
  exitProgress: SharedValue<number>;
  moveLogoToLogin: boolean;
}

export default function SplashScreen({
  exitProgress,
  moveLogoToLogin,
}: SplashScreenProps) {
  const {t, i18n} = useTranslation();
  // A row follows the layout direction (forced RTL in this app), so flip it
  // when the text direction differs, e.g. English text in an RTL layout.
  const textIsRTL = i18n.dir(i18n.language) === 'rtl';
  const taglineDirection =
    textIsRTL === I18nManager.isRTL ? 'row' : 'row-reverse';
  const logoIn = useEntrance(0, 700, EASE_OUT_QUINT);
  const wordmarkIn = useEntrance(250, 650, EASE_OUT_QUINT);
  const underlineIn = useEntrance(400, 500, EASE_OUT_EXPO);
  const taglineIn = useEntrance(520, 600, EASE_OUT);
  const bottomIn = useEntrance(900, 500, EASE_IN_OUT);

  const logoTop = useSharedValue(0);
  const onLogoLayout = (event: LayoutChangeEvent) => {
    logoTop.value = event.nativeEvent.layout.y;
  };

  const backdropFade = useFadeOut(exitProgress);
  const textFade = useFadeOut(exitProgress);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoIn.value * (moveLogoToLogin ? 1 : 1 - exitProgress.value),
    transform: [
      {
        translateY: moveLogoToLogin
          ? exitProgress.value * (LOGIN_BRAND_MARK_TOP - logoTop.value)
          : 0,
      },
      {scale: 0.7 + 0.3 * logoIn.value},
    ],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkIn.value,
    transform: [{translateY: 16 * (1 - wordmarkIn.value)}],
  }));
  const underlineStyle = useAnimatedStyle(() => ({
    opacity: underlineIn.value,
    transform: [{scaleX: underlineIn.value}],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineIn.value,
    transform: [{translateY: 10 * (1 - taglineIn.value)}],
  }));
  const bottomStyle = useAnimatedStyle(() => ({opacity: bottomIn.value}));

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFillObject, backdropFade]}>
        <SplashBackdrop />
        <Animated.View style={[styles.bottomGroup, bottomStyle]}>
          <LinearGradient
            colors={[GOLD_CLEAR, colors.ring, GOLD_CLEAR]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.divider}
          />
          <LoadingDots />
        </Animated.View>
      </Animated.View>

      <View style={styles.stack}>
        <Animated.View style={[styles.logo, logoStyle]} onLayout={onLogoLayout}>
          <BrandMark />
        </Animated.View>

        <Animated.View style={[styles.textGroup, textFade]}>
          <Animated.View style={wordmarkStyle}>
            <Typography
              variant="heading"
              family="reemKufiBold"
              align="center"
              style={styles.wordmark}>
              {WORDMARK}
            </Typography>
          </Animated.View>

          <Animated.View style={[styles.underline, underlineStyle]}>
            <LinearGradient
              colors={[GOLD_CLEAR, colors.primary, GOLD_CLEAR]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.taglineRow,
              {flexDirection: taglineDirection},
              taglineStyle,
            ]}
            accessible
            accessibilityLabel={t('splash.tagline')}>
            {/* Two equal flex halves pin the diamond to the screen's centre
                line (shared with the emblem, wordmark and gold line); each
                phrase hugs the diamond from its own side. */}
            <View
              style={[
                styles.taglineSide,
                styles.taglineSideStart,
                {flexDirection: taglineDirection},
              ]}>
              <Text
                style={[styles.tagline, textIsRTL && styles.taglineArabic]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {t('splash.taglineStart')}
              </Text>
            </View>
            <View style={styles.taglineDiamond} />
            <View
              style={[
                styles.taglineSide,
                styles.taglineSideEnd,
                {flexDirection: taglineDirection},
              ]}>
              <Text
                style={[styles.tagline, textIsRTL && styles.taglineArabic]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {t('splash.taglineEnd')}
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  stack: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 28,
  },
  // Negative margins keep the spec's 56px line box; the views stay full height
  // because Android clips overflowing children while a view's opacity is animating.
  textGroup: {
    // Full width so the tagline row can centre its diamond on the screen.
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: -WORDMARK_BLEED,
    marginBottom: -UNDERLINE_SHIFT,
  },
  wordmark: {
    fontSize: WORDMARK_SIZE,
    lineHeight: WORDMARK_LINE_HEIGHT,
    letterSpacing: 0.01 * WORDMARK_SIZE,
  },
  underline: {
    width: 48,
    height: 2,
    marginTop: UNDERLINE_GAP,
    marginBottom: 14,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  taglineRow: {
    alignSelf: 'stretch',
    alignItems: 'flex-start',
    height: TAGLINE_LINE_HEIGHT,
    paddingHorizontal: TAGLINE_EDGE_PADDING,
  },
  taglineSide: {
    flex: 1,
    minWidth: 0,
  },
  // The start half comes first in the row, so its main-axis end faces the
  // diamond; the end half's main-axis start does. Works for both directions.
  taglineSideStart: {
    justifyContent: 'flex-end',
  },
  taglineSideEnd: {
    justifyContent: 'flex-start',
  },
  tagline: {
    flexShrink: 1,
    fontFamily: fontFamilies.cairo.regular,
    fontSize: TAGLINE_SIZE,
    lineHeight: TAGLINE_LINE_HEIGHT,
    includeFontPadding: false,
    letterSpacing: 0.08 * TAGLINE_SIZE,
    color: 'rgba(196,154,60,0.6)',
  },
  // Arabic is cursive: letter spacing would open gaps in the joins and in the
  // tatweel (kashida) that stretches «حـفــظ ثـابــت» to balance the other
  // side (Android already skips spacing for Arabic; this makes it explicit).
  taglineArabic: {
    letterSpacing: 0,
  },
  // Centre (not top) sits on the letters' visual middle; rotating a square
  // about its centre keeps that point fixed. Equal margins give equal gaps.
  taglineDiamond: {
    width: DIAMOND_SIZE,
    height: DIAMOND_SIZE,
    marginTop: TAGLINE_VISUAL_MIDDLE - DIAMOND_SIZE / 2,
    marginHorizontal: DIAMOND_GAP,
    backgroundColor: 'rgba(196,154,60,0.85)',
    transform: [{rotate: '45deg'}],
  },
  bottomGroup: {
    position: 'absolute',
    bottom: 96,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 16,
  },
  divider: {
    width: 80,
    height: 1,
  },
});
