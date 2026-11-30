import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  I18nManager,
  View,
  Text,
  StyleSheet,
  NativeSyntheticEvent,
  TextLayoutEventData,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {fontFamilies} from '../../styles/typography';
import {toArabicNumerals} from '../../content';
import {
  VERSE_PREVIEW_FONT_SIZE,
  VERSE_PREVIEW_LINE_HEIGHT,
  VERSE_PREVIEW_OPTICAL_NUDGE_Y,
  VerseFitSearch,
  nextVerseFitStep,
  recordVerseFit,
  startVerseFitSearch,
} from '../../utils/versePreview.utils';
import Typography from './Typography';

interface VerseRangeRowProps {
  verseNumber: number;
  tone: 'from' | 'to' | 'single';
  text: string | null;
}

// If the platform never reports a layout for some probe, still show the line
// (clipped to one line) instead of leaving the row blank.
const FIT_REVEAL_FALLBACK_MS = 600;

function useFittedVerseText(text: string, width: number) {
  const [probe, setProbe] = useState(text);
  const [display, setDisplay] = useState(text);
  // State (not just a ref) so the row re-renders when fitting finishes even
  // if the full text already fits and `display` doesn't change.
  const [fittedKey, setFittedKey] = useState('');
  const searchRef = useRef<VerseFitSearch | null>(null);
  const searchKeyRef = useRef('');
  const doneKeyRef = useRef('');
  const lastEventRef = useRef('');

  useEffect(() => {
    searchRef.current = null;
    searchKeyRef.current = '';
    doneKeyRef.current = '';
    lastEventRef.current = '';
    setProbe(text);
    setDisplay(text);
  }, [text, width]);

  const onTextLayout = useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      if (width <= 0) {
        return;
      }
      const doneKey = `${width}|${text}`;
      if (doneKeyRef.current === doneKey) {
        return;
      }
      const eventKey = `${doneKey}|${probe}`;
      if (lastEventRef.current === eventKey) {
        return;
      }
      lastEventRef.current = eventKey;

      const lines = event.nativeEvent.lines;
      const firstWidth = lines[0]?.width ?? 0;
      const overflows = lines.length > 1 || firstWidth > width + 0.5;

      const finish = (value: string) => {
        doneKeyRef.current = doneKey;
        setFittedKey(doneKey);
        setDisplay(value);
      };

      let search = searchRef.current;
      if (!search || searchKeyRef.current !== doneKey) {
        // First measurement is the full verse, without dots.
        if (!overflows) {
          finish(text);
          return;
        }
        search = startVerseFitSearch(text);
        searchRef.current = search;
        searchKeyRef.current = doneKey;
      } else {
        recordVerseFit(search, probe, !overflows);
      }

      // Never asks for a probe that was already measured (incl. this one),
      // so the next setProbe always changes the text and gets a new layout.
      const step = nextVerseFitStep(search);
      if (step.done) {
        finish(step.value);
      } else {
        setProbe(step.probe);
      }
    },
    [text, width, probe],
  );

  const fitted = width > 0 && fittedKey === `${width}|${text}`;
  return {probe, display, fitted, onTextLayout};
}

function VersePreview({text}: {text: string}) {
  const [width, setWidth] = useState(0);
  const {probe, display, fitted, onTextLayout} = useFittedVerseText(
    text,
    width,
  );
  // Fade the line in once the ellipsis search settles instead of popping it.
  const opacity = useSharedValue(0);
  const [fallbackReveal, setFallbackReveal] = useState(false);
  useEffect(() => {
    setFallbackReveal(false);
    const timer = setTimeout(
      () => setFallbackReveal(true),
      FIT_REVEAL_FALLBACK_MS,
    );
    return () => clearTimeout(timer);
  }, [text]);
  const visible = fitted || fallbackReveal;
  useEffect(() => {
    opacity.value = visible ? withTiming(1, {duration: 160}) : 0;
  }, [visible, opacity]);
  const fadeStyle = useAnimatedStyle(() => ({opacity: opacity.value}));

  return (
    <View
      style={styles.textWrap}
      onLayout={event => {
        const next = Math.floor(event.nativeEvent.layout.width);
        if (next !== width) {
          setWidth(next);
        }
      }}>
      {width > 0 ? (
        <Text
          pointerEvents="none"
          style={[styles.text, styles.measure, {width}]}
          onTextLayout={onTextLayout}>
          {probe}
        </Text>
      ) : null}
      {/* Hidden until the ellipsis search settles, so the line doesn't
          visibly re-flow a few times while the card is opening. */}
      <Animated.Text style={[styles.text, fadeStyle]} numberOfLines={1}>
        {display}
      </Animated.Text>
    </View>
  );
}

export default function VerseRangeRow({
  verseNumber,
  tone,
  text,
}: VerseRangeRowProps) {
  const {t} = useTranslation();
  const label = t(`common.${tone}`);

  return (
    <View style={styles.row}>
      <View style={[styles.badge, styles.opticalNudge]}>
        <Typography family="cairo" weight="bold" style={styles.badgeText}>
          {toArabicNumerals(verseNumber)}
        </Typography>
      </View>
      <Typography family="cairo" style={[styles.label, styles.opticalNudge]}>
        {label}
      </Typography>
      {/* The text slot always reserves its 40dp line, so a row keeps the
          same height before and after the ayah text arrives. Otherwise the
          card grew mid-animation and the expand jumped a second time. */}
      {text ? <VersePreview text={text} /> : <View style={styles.textWrap} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'visible',
  },
  opticalNudge: {
    transform: [{translateY: VERSE_PREVIEW_OPTICAL_NUDGE_Y}],
  },
  badge: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(196,154,60,0.12)',
  },
  badgeText: {
    color: colors.primary,
    fontSize: 8,
    lineHeight: 20,
  },
  label: {
    fontSize: 10,
    lineHeight: 16,
    color: colors.mutedForeground,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  textWrap: {
    flex: 1,
    minHeight: VERSE_PREVIEW_LINE_HEIGHT,
    justifyContent: 'center',
    overflow: 'visible',
  },
  // Amiri Quran typo metrics need a 40px line (see versePreview.utils.ts).
  // includeFontPadding is off so Android doesn't shrink the box and clip marks.
  // The glyph body is optically aligned with the badge/label via opticalNudge
  // rather than translating this text (which would clip tall tashkeel).
  text: {
    fontFamily: fontFamilies.amiriQuran,
    fontSize: VERSE_PREVIEW_FONT_SIZE,
    lineHeight: VERSE_PREVIEW_LINE_HEIGHT,
    color: colors.dimmedForeground,
    includeFontPadding: false,
    textAlignVertical: 'center',
    // Physically right-aligned in both layout directions. On Android (RN
    // 0.79) `textAlign: 'right'` inside an RTL layout resolves to the
    // *opposite* edge for RTL script, which pushed the ayah to the left.
    // Natural alignment ('auto') already starts RTL text at the right there;
    // in an LTR layout 'right' is the physical right edge.
    textAlign: I18nManager.isRTL ? 'auto' : 'right',
    writingDirection: 'rtl',
  },
  measure: {
    position: 'absolute',
    opacity: 0,
  },
});
