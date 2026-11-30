import React, {memo} from 'react';
import {Text, StyleSheet} from 'react-native';
import {colors} from '../../../styles/colors';
import {Word as WordType} from '../../../types/quran-pager.types';

interface WordProps {
  word: WordType;
  fontFamily: string;
  fontSize?: number;
  lineHeight?: number;
  isHighlighted?: boolean;
  showSpaceBefore?: boolean;
}

/**
 * Word component - Renders a single Quranic word
 * Handles individual word highlighting and text display
 */
const Word: React.FC<WordProps> = ({
  word,
  fontFamily,
  fontSize,
  lineHeight,
  isHighlighted = false,
  showSpaceBefore = false,
}) => {
  const wordText = word.codeV1 || word.textUthmani || word.text || '';

  return (
    <Text
      // The page font is sized to fit the screen; the system font scale
      // would break that fit.
      allowFontScaling={false}
      style={[
        styles.text,
        {
          fontFamily,
          fontSize,
          lineHeight,
        },
        isHighlighted && styles.wordHighlighted,
      ]}>
      {showSpaceBefore ? ' ' : ''}
      {wordText}
    </Text>
  );
};

const styles = StyleSheet.create({
  text: {
    textAlign: 'center',
    writingDirection: 'rtl',
    color: colors.mushafText,
  },
  wordHighlighted: {
    backgroundColor: colors.rangeHighlight,
  },
});

export default memo(Word);
