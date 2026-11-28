import React, {useCallback, useMemo, useState} from 'react';
import {View, Text, StyleSheet, LayoutChangeEvent} from 'react-native';
import {Verse} from '../../../types/quran-pager.types';
import {getLineDataFromVerses} from '../utils/groupLinesByVerses';
import {colors} from '../../../styles/colors';
import Line from './Line';
import {computePageFit} from '../utils/pageFit';
import {isSurahStartLine, shouldShowBismillah} from '../utils/lineHelpers';
import {toArabicNumerals} from '../../../content';
import {useAppSelector} from '../../../store/hooks';
import {selectSelectedVerseKeys} from '../../../features/Memorization/memorizationSelectionSlice';

const SMALLER_PAGES = [1, 2];

interface PageProps {
  verses: Verse[];
  pageNumber: number;
  fontFamily: string;
  /** Fallback; the page sizes its own font to fill the measured area. */
  fontSize?: number;
  showPageFooter?: boolean;
  highlightedLineKeys?: Set<string>;
  selectionMode?: boolean;
}

/**
 * Page component - Renders a single Quran page with all its lines
 * Adapted from quran.com-frontend-next ReadingView/Page.tsx
 *
 * A page contains multiple lines organized by the Mushaf layout
 * Lines are distributed evenly within the available screen space
 */
const Page: React.FC<PageProps> = ({
  verses,
  pageNumber,
  fontFamily,
  fontSize = 26,
  showPageFooter = true,
  highlightedLineKeys: externalHighlightedLineKeys,
  selectionMode = false,
}) => {
  // Get selected verse keys from Redux when in selection mode
  const selectedVerseKeysFromRedux = useAppSelector(selectSelectedVerseKeys);
  const selectedVerseKeys = useMemo(() => {
    if (selectionMode) {
      return selectedVerseKeysFromRedux;
    }
    return new Set<string>();
  }, [selectionMode, selectedVerseKeysFromRedux]);

  // Group verses into lines for proper Mushaf layout
  const lines = useMemo(
    () => (verses.length > 0 ? getLineDataFromVerses(verses) : []),
    [verses],
  );

  // Measured size of the area the lines fill. The area is flex-sized, so it
  // doesn't depend on the lines and a measurement never triggers another.
  const [area, setArea] = useState<{width: number; height: number} | null>(
    null,
  );
  const handleAreaLayout = useCallback((event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    setArea(current =>
      current &&
      Math.abs(current.width - width) < 0.5 &&
      Math.abs(current.height - height) < 0.5
        ? current
        : {width, height},
    );
  }, []);

  const fit = useMemo(() => {
    if (!area) {
      return null;
    }
    let headerCount = 0;
    let basmalaCount = 0;
    lines.forEach(line => {
      const first = line.words[0];
      if (isSurahStartLine(first.verseNumber, first.position)) {
        headerCount += 1;
        if (
          shouldShowBismillah(
            first.verseNumber,
            first.position,
            first.chapterId,
          )
        ) {
          basmalaCount += 1;
        }
      }
    });
    return computePageFit({
      pageNumber,
      width: area.width,
      height: area.height,
      textLineCount: lines.length,
      headerCount,
      basmalaCount,
    });
  }, [area, lines, pageNumber]);

  const isSmallerPage = useMemo(
    () => SMALLER_PAGES.includes(pageNumber),
    [pageNumber],
  );

  // For selection mode, pass selected verse keys; otherwise use line keys for backwards compatibility
  const highlightedLineKeys = useMemo(() => {
    if (selectionMode) {
      // In selection mode, we don't use line keys
      return undefined;
    }
    if (externalHighlightedLineKeys) {
      return externalHighlightedLineKeys;
    }
    return undefined;
  }, [selectionMode, externalHighlightedLineKeys]);

  return (
    <View style={styles.container}>
      <View style={styles.versesContainer} onLayout={handleAreaLayout}>
        <View
          style={[
            styles.linesContainer,
            isSmallerPage
              ? styles.linesContainerCompact
              : styles.linesContainerFill,
          ]}>
          {/* Lines wait for the measurement so they render once, already at
              their final size (no resize flicker). */}
          {area
            ? lines.map(line => (
                <Line
                  key={line.lineKey}
                  lineKey={line.lineKey}
                  words={line.words}
                  pageNumber={line.pageNumber}
                  lineNumber={line.lineNumber}
                  fontFamily={fontFamily}
                  fontSize={fit?.fontSize ?? fontSize}
                  lineHeight={fit?.lineHeight}
                  highlightedLineKeys={highlightedLineKeys}
                  selectionMode={selectionMode}
                  selectedVerseKeys={selectedVerseKeys}
                />
              ))
            : null}
        </View>
      </View>

      {showPageFooter && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>{toArabicNumerals(pageNumber)}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    paddingHorizontal: 16,
    // Breathing room so the first line doesn't hug the card's top edge.
    paddingTop: 14,
    gap: 2,
  },
  versesContainer: {
    flex: 1,
  },
  linesContainer: {
    justifyContent: 'space-evenly',
  },
  // Full pages spread their lines over the whole height; the two short
  // opening pages keep their lines together at the top.
  linesContainerFill: {
    flex: 1,
  },
  linesContainerCompact: {
    flexGrow: 0,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  footerText: {
    fontFamily: 'Cairo_400Regular',
    fontSize: 12,
    color: colors.mushafBrownFaded,
  },
});

export default Page;
