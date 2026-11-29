import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {toArabicNumerals} from '../../content';
import Typography from './Typography';

interface VerseRangeRowProps {
  verseNumber: number;
  tone: 'from' | 'to' | 'single';
  text: string | null;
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
      <View style={styles.badge}>
        <Typography family="cairo" weight="bold" style={styles.badgeText}>
          {toArabicNumerals(verseNumber)}
        </Typography>
      </View>
      <Typography family="cairo" style={styles.label}>
        {label}
      </Typography>
      {text ? (
        <Typography
          family="amiriQuran"
          numberOfLines={1}
          ellipsizeMode="tail"
          style={styles.text}>
          {text}
        </Typography>
      ) : null}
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
    color: colors.mutedForeground,
  },
  // Amiri Quran (unitsPerEm 1000): typo ascent/descent 1815/-634 = 2.449×,
  // sample ink up to 36.88px at size 15 (2:37 ascent 26.5, 2:75 descent 10.38).
  // lineHeight 24 (1.6×) clipped tashkeel; 40 (2.67×) clears the ink in every
  // baseline placement. includeFontPadding must be off so Android doesn't
  // shrink the box back toward the typo metrics and clip marks.
  text: {
    flex: 1,
    fontSize: 15,
    lineHeight: 40,
    color: colors.dimmedForeground,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
