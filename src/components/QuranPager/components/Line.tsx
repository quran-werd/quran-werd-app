import React, {memo, useMemo} from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {colors} from '../../../styles/colors';
import {Word} from '../../../types/quran-pager.types';
import BasmalaSvg from '../../shared/icons/BasmalaSvg';
import SurahHeader from './SurahHeader';
import WordComponent from './Word';
import PendingDot from './PendingDot';
import {useLineSelection} from '../context';
import {useAppSelector, useAppDispatch} from '../../../store/hooks';
import {
  selectPendingStartVerse,
  selectRanges,
  setPendingStartVerse,
  addVerseRange,
  removeRange,
} from '../../../features/Memorization/memorizationSelectionSlice';
import {findSingleVerseRange} from '../utils/verseSelection.utils';
import {isSurahStartLine, shouldShowBismillah} from '../utils/lineHelpers';

interface LineProps {
  words: Word[];
  lineKey: string;
  pageNumber: number;
  lineNumber: number;
  fontFamily: string;
  fontSize?: number;
  /** Fixed line box height; each line is exactly this tall. */
  lineHeight?: number;
  isHighlighted?: boolean;
  highlightedWordIds?: Set<number>;
  highlightedLineKeys?: Set<string>;
  selectionMode?: boolean;
  selectedVerseKeys?: Set<string>;
}

/**
 * Line component - Renders a single line of Quranic text
 * Adapted from quran.com-frontend-next ReadingView/Line.tsx
 *
 * Each line contains multiple words that should be displayed together
 * as they appear in the physical Mushaf layout
 */
const Line: React.FC<LineProps> = ({
  words,
  lineKey,
  pageNumber: _pageNumber,
  lineNumber: _lineNumber,
  fontFamily,
  fontSize,
  lineHeight,
  isHighlighted = false,
  highlightedWordIds,
  highlightedLineKeys,
  selectionMode = false,
  selectedVerseKeys = new Set<string>(),
}) => {
  // Try to get line selection context (only available when not in selection mode)
  let toggleLineSelection: (lineKey: string) => void = () => {};
  let isSelectedFromContext: (lineKey: string) => boolean = () => false;
  try {
    const lineSelection = useLineSelection();
    toggleLineSelection = lineSelection.toggleLineSelection;
    isSelectedFromContext = lineSelection.isLineSelected;
  } catch (error) {
    // Context not available - fine
  }

  // Get verse selection state from Redux when in selection mode
  const dispatch = useAppDispatch();
  const pendingStartVerse = useAppSelector(selectPendingStartVerse);
  const ranges = useAppSelector(selectRanges);

  const isSurahStart = isSurahStartLine(
    words[0].verseNumber,
    words[0].position,
  );
  const isShowBismillah = shouldShowBismillah(
    words[0].verseNumber,
    words[0].position,
    words[0].chapterId,
  );

  // Group words by verse for verse-level selection
  const wordsByVerse = useMemo(() => {
    const grouped: Record<string, Word[]> = {};
    words.forEach(word => {
      const verseKey = word.verseKey;
      if (!grouped[verseKey]) {
        grouped[verseKey] = [];
      }
      grouped[verseKey].push(word);
    });
    return grouped;
  }, [words]);

  // Handle verse press/tap in selection mode
  const handleVersePress = (verseKey: string) => {
    if (!selectionMode) {
      return;
    }

    // Check if this verse is already selected (part of any range)
    const isVerseAlreadySelected = selectedVerseKeys.has(verseKey);

    if (!pendingStartVerse) {
      // No pending start verse - check if this verse is already selected
      // Check if this verse is already selected in a single-verse range
      const singleVerseRange = findSingleVerseRange(verseKey, ranges);

      if (singleVerseRange) {
        // Verse is already selected in a single-verse range (third click)
        // Remove the single-verse range
        dispatch(removeRange(singleVerseRange.id));
      } else if (isVerseAlreadySelected) {
        // Verse is already selected in a range - ignore click
        // Don't allow clicking on already selected verses
        return;
      } else {
        // First click - set as start
        dispatch(setPendingStartVerse(verseKey));
      }
    } else {
      // Second click - create range
      dispatch(addVerseRange({startKey: pendingStartVerse, endKey: verseKey}));
    }
  };

  // Handle line press (for non-selection mode)
  const handleLinePress = () => {
    if (!selectionMode) {
      toggleLineSelection(lineKey);
    }
  };

  // Determine if a verse is selected using Redux selector
  const isVerseSelected = (verseKey: string): boolean => {
    if (selectionMode) {
      return selectedVerseKeys.has(verseKey);
    }
    return false;
  };

  // Determine if a verse is pending (waiting for end selection)
  const isVersePending = (verseKey: string): boolean => {
    if (!selectionMode) {
      return false;
    }
    return pendingStartVerse === verseKey;
  };

  // Determine if the entire line should be highlighted (for non-selection mode)
  const isLineHighlighted = useMemo(() => {
    if (selectionMode) {
      return false; // Don't use line highlighting in selection mode
    }

    // Check if selected from context
    const selectedFromContext = isSelectedFromContext(lineKey);
    if (selectedFromContext) {
      return true;
    }

    // Check external highlightedLineKeys prop
    if (highlightedLineKeys) {
      return highlightedLineKeys.has(lineKey);
    }

    // Fallback to isHighlighted prop for backwards compatibility
    return isHighlighted;
  }, [
    highlightedLineKeys,
    lineKey,
    isHighlighted,
    selectionMode,
    // isSelectedFromContext is from context and stable, but linter doesn't know that
  ]);

  // Determine if a word should be highlighted
  const isWordHighlighted = (word: Word): boolean => {
    if (highlightedWordIds) {
      return highlightedWordIds.has(word.id);
    }
    if (selectionMode) {
      // In selection mode, the verse container already shows the highlight
      // background, so words shouldn't double it up.
      return false;
    }
    // If no specific word IDs provided, use line highlighting for words
    return isLineHighlighted;
  };

  return (
    <React.Fragment key={lineKey}>
      {isSurahStart && (
        <View style={styles.bismillahContainer}>
          <SurahHeader chapterId={words[0].chapterId} />
          {isShowBismillah && <BasmalaSvg color={colors.mushafBrownDeep} />}
        </View>
      )}
      {selectionMode ? (
        // In selection mode: render verses separately, each clickable
        <View
          style={[styles.container, lineHeight ? {height: lineHeight} : null]}>
          <View style={styles.wordsContainer}>
            {Object.entries(wordsByVerse).map(
              ([verseKey, verseWords], verseIndex) => {
                const verseSelected = isVerseSelected(verseKey);
                const versePending = isVersePending(verseKey);
                const isVerseStartLine = verseWords.some(
                  word => word.position === 1,
                );

                return (
                  <Pressable
                    key={verseKey}
                    onPress={() => handleVersePress(verseKey)}
                    style={[
                      styles.verseContainer,
                      // The fixed line height replaces the 1dp vertical padding.
                      lineHeight ? styles.verseContainerFixedHeight : null,
                      verseSelected && styles.verseHighlighted,
                      versePending && styles.versePending,
                      versePending &&
                        isVerseStartLine &&
                        styles.versePendingStart,
                    ]}>
                    {versePending && isVerseStartLine ? <PendingDot /> : null}
                    {verseWords.map((word, wordIndex) => {
                      const shouldHighlight = isWordHighlighted(word);

                      return (
                        <WordComponent
                          key={`${word.id}-${wordIndex}`}
                          word={word}
                          fontFamily={fontFamily}
                          fontSize={fontSize}
                          lineHeight={lineHeight}
                          isHighlighted={shouldHighlight}
                          // One normal space between words and between verses
                          // (verse boxes have no side padding), except before
                          // the line's first word.
                          showSpaceBefore={wordIndex > 0 || verseIndex > 0}
                        />
                      );
                    })}
                  </Pressable>
                );
              },
            )}
          </View>
        </View>
      ) : (
        // Normal mode: render line as before
        <Pressable
          onPress={handleLinePress}
          style={[
            styles.container,
            lineHeight ? {height: lineHeight} : null,
            isLineHighlighted && styles.lineHighlighted,
          ]}>
          <View style={styles.wordsContainer}>
            {words.map((word, index) => {
              const shouldHighlight = isWordHighlighted(word);

              return (
                <WordComponent
                  key={`${word.id}-${index}`}
                  word={word}
                  fontFamily={fontFamily}
                  fontSize={fontSize}
                  lineHeight={lineHeight}
                  isHighlighted={shouldHighlight}
                  showSpaceBefore={index > 0}
                />
              );
            })}
          </View>
        </Pressable>
      )}
    </React.Fragment>
  );
};

/**
 * Custom comparison function for memoization
 * Only re-render if:
 * 1. lineKey changed
 * 2. Number of words changed
 * 3. Font changed
 * 4. Highlight state changed
 */
const arePropsEqual = (prevProps: LineProps, nextProps: LineProps): boolean => {
  // Compare highlightedWordIds Sets
  const prevWordIds = prevProps.highlightedWordIds;
  const nextWordIds = nextProps.highlightedWordIds;
  const wordIdsEqual: boolean =
    prevWordIds === nextWordIds ||
    (prevWordIds &&
      nextWordIds &&
      prevWordIds.size === nextWordIds.size &&
      [...prevWordIds].every(id => nextWordIds.has(id))) ||
    (!prevWordIds && !nextWordIds);

  // Compare highlightedLineKeys Sets
  const prevLineKeys = prevProps.highlightedLineKeys;
  const nextLineKeys = nextProps.highlightedLineKeys;
  const lineKeysEqual: boolean =
    prevLineKeys === nextLineKeys ||
    (prevLineKeys &&
      nextLineKeys &&
      prevLineKeys.size === nextLineKeys.size &&
      [...prevLineKeys].every(key => nextLineKeys.has(key))) ||
    (!prevLineKeys && !nextLineKeys);

  // Compare selectedVerseKeys Sets (for selection mode)
  const prevVerseKeys = prevProps.selectedVerseKeys;
  const nextVerseKeys = nextProps.selectedVerseKeys;
  const verseKeysEqual: boolean =
    prevVerseKeys === nextVerseKeys ||
    (prevVerseKeys &&
      nextVerseKeys &&
      prevVerseKeys.size === nextVerseKeys.size &&
      [...prevVerseKeys].every(key => nextVerseKeys.has(key))) ||
    (!prevVerseKeys && !nextVerseKeys);

  return (
    prevProps.lineKey === nextProps.lineKey &&
    prevProps.words.length === nextProps.words.length &&
    prevProps.fontFamily === nextProps.fontFamily &&
    prevProps.fontSize === nextProps.fontSize &&
    prevProps.lineHeight === nextProps.lineHeight &&
    prevProps.isHighlighted === nextProps.isHighlighted &&
    prevProps.selectionMode === nextProps.selectionMode &&
    wordIdsEqual &&
    lineKeysEqual &&
    verseKeysEqual
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'space-between',
  },
  lineHighlighted: {
    backgroundColor: colors.rangeHighlight,
  },
  verseContainer: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    paddingVertical: 1,
    // Tiny side padding so highlighted verses keep a hairline gap; verses are
    // otherwise separated by a normal word space.
    paddingHorizontal: 1,
    borderRadius: 4,
  },
  verseContainerFixedHeight: {
    paddingVertical: 0,
  },
  verseHighlighted: {
    backgroundColor: colors.rangeHighlight,
  },
  versePending: {
    backgroundColor: 'rgba(196,154,60,0.08)',
  },
  // Marks where the range starts. Use start (not right): React Native swaps
  // left/right in RTL, which put the bar at the end of the line.
  versePendingStart: {
    borderStartWidth: 3,
    borderStartColor: 'rgba(196,154,60,0.7)',
  },
  wordsContainer: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'center',
  },
  bismillahContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default memo(Line, arePropsEqual);
