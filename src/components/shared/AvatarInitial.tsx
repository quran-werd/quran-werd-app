import React from 'react';
import {Platform, StyleSheet, Text} from 'react-native';
import {colors} from '../../styles/colors';
import {fontFamilies} from '../../styles/typography';
import {cairoInitialOffset} from '../../utils/cairoOptical.utils';

interface AvatarInitialProps {
  letter: string;
  fontSize: number;
}

/**
 * One gold Cairo Bold letter, optically centred (by its ink, not its line
 * box) inside a round avatar that centres its child.
 */
export default function AvatarInitial({letter, fontSize}: AvatarInitialProps) {
  const lineHeight = Math.round(fontSize * 1.4);
  const {x, y} = cairoInitialOffset(letter, fontSize, lineHeight);
  return (
    <Text
      style={[
        styles.text,
        {
          fontSize,
          lineHeight,
          ...(Platform.OS === 'ios'
            ? {top: y, transform: [{translateX: x}]}
            : {transform: [{translateX: x}, {translateY: y}]}),
        },
      ]}
      allowFontScaling={false}>
      {letter}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fontFamilies.cairo.bold,
    color: colors.primary,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
