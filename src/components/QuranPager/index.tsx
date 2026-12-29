import React, {useState, useRef, useCallback, useMemo, useEffect} from 'react';
import {View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import PagerView from 'react-native-pager-view';
import {PageContainer} from './components';
import {
  CloseIcon,
  SearchIcon,
  UndoIcon,
  RedoIcon,
  IconButton,
} from './components/PagerIcons';
import {getJuzNumber, toArabicNumerals, totalPagesCount} from '../../content';
import {
  useMushafLocalStoreData,
  useOptionalMushafLocalStoreData,
} from '../../services/mushafLocalStore';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import Typography from '../shared/Typography';
import Button from '../shared/Button';
import Toast from '../shared/Toast';
import type {Verse} from '../../types/quran-pager.types';
import {LineSelectionProvider} from './context';
import {MemorizationSelectionSheet} from './components/MemorizationSelectionSheet';
import {JumpSheet} from './components/JumpSheet';
import {SaveMemorizationRange} from '../../types/memorization.types';
import {useAppSelector, useAppDispatch} from '../../store/hooks';
import {
  undo,
  redo,
  selectCanUndo,
  selectCanRedo,
  selectPendingStartVerse,
  selectSelectedVerseKeys,
  selectMergeEvent,
  clearMergeEvent,
} from '../../features/Memorization/memorizationSelectionSlice';

interface QuranPagerProps {
  initialPage?: number;
  fontSize?: number;
  showHeader?: boolean;
  onPageChange?: (page: number) => void;
  selectionMode?: boolean;
  onSave?: (ranges: SaveMemorizationRange[]) => void | Promise<void>;
}

interface PageCache {
  [pageNumber: number]: {
    verses: Verse[];
    fontFamily: string;
  };
}

/**
 * QuranPager - Swipeable page display
 * Adapted from quran.com-frontend-next ReadingView structure
 *
 * Features:
 * - Swipeable pages with gesture support
 * - Verse grouping matching physical Mushaf
 * - Page-specific QCF fonts
 * - Clean header with chapter name and Juz information
 * - Optimized rendering with windowed pages
 */
const QuranPagerContent: React.FC<QuranPagerProps> = ({
  initialPage = 1,
  fontSize,
  showHeader = true,
  onPageChange,
  selectionMode = false,
  onSave,
}) => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const store = useMushafLocalStoreData();
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [bottomSheetVisible, setBottomSheetVisible] = useState(false);
  const [jumpSheetVisible, setJumpSheetVisible] = useState(false);
  const pagerRef = useRef<PagerView>(null);

  // Cache for storing fetched page data
  const pageCacheRef = useRef<PageCache>({});

  // Window size: render current page + 2 before + 2 after = 5 pages total
  const WINDOW_SIZE = 2;

  // Callback to cache page data after fetching
  const handlePageDataLoaded = useCallback(
    (pageNumber: number, verses: Verse[], fontFamily: string) => {
      pageCacheRef.current[pageNumber] = {verses, fontFamily};
    },
    [],
  );

  // Handle page selection change
  const handlePageSelected = useCallback(
    (e: any) => {
      const newPage = e.nativeEvent.position + 1; // Convert 0-based to 1-based
      setCurrentPage(newPage);
      onPageChange?.(newPage);
    },
    [onPageChange],
  );

  // Get chapter and Juz information for the current page
  const currentPageSurahRanges = store.pageMap[currentPage] ?? [];
  const firstSurah = currentPageSurahRanges[0]?.surah ?? 1;
  const firstVerse = currentPageSurahRanges[0]?.start ?? 1;
  const juzNumber = getJuzNumber(firstSurah, firstVerse);
  const surahNameArabic = store.surahMap[firstSurah]?.nameArabic ?? '';

  // Check if a page should be rendered (within window)
  const shouldRenderPage = useCallback(
    (pageNumber: number) => {
      return Math.abs(pageNumber - currentPage) <= WINDOW_SIZE;
    },
    [currentPage],
  );

  // Collect all verses from cached pages for bottom sheet
  // Note: We update this whenever currentPage changes as cache updates
  const allVerses = useMemo(() => {
    const verses: Verse[] = [];
    Object.values(pageCacheRef.current).forEach(pageData => {
      if (pageData.verses) {
        verses.push(...pageData.verses);
      }
    });
    return verses;
    // currentPage is used as a dependency to trigger re-computation when cache might update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // Undo/Redo functionality for selection mode
  const dispatch = useAppDispatch();
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);
  const pendingStartVerse = useAppSelector(selectPendingStartVerse);
  const selectedVerseKeys = useAppSelector(selectSelectedVerseKeys);
  const mergeEvent = useAppSelector(selectMergeEvent);
  // While a range toast shows it takes the place of the "show selection"
  // button in the bottom toolbar, so nothing floats over the Mushaf page.
  // While the selection sheet is open the button stays, so the sheet can
  // always be closed from the toolbar.
  const showPendingToast =
    !!pendingStartVerse && !mergeEvent && !bottomSheetVisible;
  const showMergeToast = !!mergeEvent && !bottomSheetVisible;
  const showRangeToast = showPendingToast || showMergeToast;

  const handleUndo = useCallback(() => {
    dispatch(undo());
  }, [dispatch]);
  const handleRedo = useCallback(() => {
    dispatch(redo());
  }, [dispatch]);

  // Auto-dismiss the merge-success toast (docs/design.md §4.4)
  useEffect(() => {
    if (!mergeEvent) {
      return;
    }
    const timeout = setTimeout(() => dispatch(clearMergeEvent()), 2800);
    return () => clearTimeout(timeout);
  }, [mergeEvent, dispatch]);

  // Jump to page
  const handleJumpToPage = useCallback(
    (pageNum: number) => {
      // Navigate to the target page (convert to 0-based index)
      pagerRef.current?.setPage(pageNum - 1);
      setCurrentPage(pageNum);
      onPageChange?.(pageNum);
      setJumpSheetVisible(false);
    },
    [onPageChange],
  );

  // Jump to chapter
  const handleJumpToChapter = useCallback(
    (chapterNumber: number) => {
      const targetPage = store.surahMap[chapterNumber]?.startPage;
      if (targetPage) {
        pagerRef.current?.setPage(targetPage - 1);
        setCurrentPage(targetPage);
        onPageChange?.(targetPage);
        setJumpSheetVisible(false);
      }
    },
    [onPageChange, store],
  );

  const handleOpenJumpSheet = useCallback(() => {
    setJumpSheetVisible(true);
  }, []);

  const handleCloseJumpSheet = useCallback(() => {
    setJumpSheetVisible(false);
  }, []);

  // Render pages with windowing for performance
  // Only render content for current page +/- WINDOW_SIZE
  // Memoized to avoid re-creating all 604 page elements on every render
  const pages = useMemo(() => {
    const pagesArray = [];
    for (let i = 1; i <= totalPagesCount; i++) {
      const isInWindow = shouldRenderPage(i);

      pagesArray.push(
        <View key={i} style={styles.page}>
          {isInWindow ? (
            <PageContainer
              pageNumber={i}
              fontSize={fontSize}
              showPageFooter={true}
              onDataLoaded={handlePageDataLoaded}
              selectionMode={selectionMode}
            />
          ) : (
            // Placeholder for pages outside window
            <View style={styles.placeholder} />
          )}
        </View>,
      );
    }
    return pagesArray;
  }, [fontSize, shouldRenderPage, handlePageDataLoaded, selectionMode]);

  const content = (
    <View style={[styles.container, !showHeader && {paddingTop: insets.top}]}>
      {showHeader && (
        <View style={[styles.topBar, {paddingTop: insets.top + 4}]}>
          <IconButton onPress={() => navigation.goBack()} size={28}>
            <CloseIcon />
          </IconButton>
          <Typography
            variant="label"
            family="amiriBold"
            style={styles.topBarSurah}>
            {surahNameArabic}
          </Typography>
          <Typography variant="caption" color="muted" style={styles.topBarJuz}>
            {t('quran.juz', {number: toArabicNumerals(juzNumber)})}
          </Typography>
        </View>
      )}

      <View style={styles.pagerContainer}>
        <PagerView
          ref={pagerRef}
          style={styles.pagerView}
          initialPage={initialPage - 1} // Convert 1-based to 0-based
          onPageSelected={handlePageSelected}
          orientation="horizontal"
          overdrag={false}
          offscreenPageLimit={2}>
          {pages}
        </PagerView>
      </View>

      {/* Bottom sheet for selection mode */}
      {selectionMode && onSave && (
        <MemorizationSelectionSheet
          visible={bottomSheetVisible}
          onClose={() => setBottomSheetVisible(false)}
          onSave={onSave}
          onSaved={() => navigation.goBack()}
          verses={allVerses}
        />
      )}

      {/* Bottom toolbar for selection mode */}
      {selectionMode && (
        <View
          style={[
            styles.toolbar,
            {paddingTop: 12, paddingBottom: 4 + insets.bottom},
          ]}>
          <View style={styles.toolbarActionsGroup}>
            <IconButton onPress={handleOpenJumpSheet} size={34}>
              <SearchIcon />
            </IconButton>
            <IconButton onPress={handleUndo} disabled={!canUndo} size={34}>
              <UndoIcon disabled={!canUndo} />
            </IconButton>
            <IconButton onPress={handleRedo} disabled={!canRedo} size={34}>
              <RedoIcon disabled={!canRedo} />
            </IconButton>
          </View>
          {/* The button stays mounted (invisible) while a toast shows, so the
              slot keeps its size and the toolbar never shifts. The toasts are
              laid over it, out of the row's flow, so an exiting toast and the
              returning button overlap instead of sitting side by side. */}
          <View style={styles.toolbarSelectionSlot}>
            <View
              style={showRangeToast && styles.toolbarHidden}
              pointerEvents={showRangeToast ? 'none' : 'auto'}
              accessibilityElementsHidden={showRangeToast}
              importantForAccessibility={
                showRangeToast ? 'no-hide-descendants' : 'auto'
              }>
              <Button
                title={
                  selectedVerseKeys.size > 0
                    ? t('memorization.selection.showSelectionCount', {
                        count: selectedVerseKeys.size,
                      })
                    : t('memorization.selection.showSelection')
                }
                onPress={() => setBottomSheetVisible(!bottomSheetVisible)}
                variant={bottomSheetVisible ? 'ghostActive' : 'ghost'}
                style={styles.toolbarShowSelectionButton}
                textStyle={styles.toolbarShowSelectionText}
              />
            </View>
            <View style={styles.toolbarToastLayer} pointerEvents="none">
              <View style={styles.toolbarToastItem}>
                <Toast
                  visible={showPendingToast}
                  variant="pending"
                  title={t('memorization.selection.pendingToastTitle')}
                />
              </View>
              <View style={styles.toolbarToastItem}>
                <Toast
                  visible={showMergeToast}
                  variant="merge"
                  title={t('memorization.selection.mergeToastTitle')}
                />
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Jump Sheet */}
      {selectionMode && (
        <JumpSheet
          visible={jumpSheetVisible}
          onClose={handleCloseJumpSheet}
          onJumpToChapter={handleJumpToChapter}
          onJumpToPage={handleJumpToPage}
        />
      )}
    </View>
  );

  // Wrap with line selection provider (verse selection is handled by Redux)
  if (!selectionMode) {
    return <LineSelectionProvider>{content}</LineSelectionProvider>;
  }

  // In selection mode, no provider needed - using Redux instead
  return content;
};

const styles = StyleSheet.create({
  waiting: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 8,
  },
  topBarSurah: {
    marginStart: 4,
  },
  topBarJuz: {
    marginStart: 'auto',
  },
  pagerContainer: {
    flex: 1,
    marginHorizontal: 12,
    marginVertical: 0,
    overflow: 'hidden',
  },
  pagerView: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.mushafPageTop,
    borderRadius: radius.xl,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 2,
    gap: 8,
  },
  toolbarActionsGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  toolbarShowSelectionButton: {
    paddingVertical: 0,
    paddingHorizontal: 16,
    minHeight: 34,
    height: 34,
    borderRadius: radius.full,
  },
  toolbarShowSelectionText: {
    fontSize: 13,
  },
  toolbarSelectionSlot: {
    justifyContent: 'center',
  },
  toolbarHidden: {
    opacity: 0,
  },
  toolbarToastLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  // Each toast is pinned to the button's outer edge, in the same spot, so a
  // pending -> merge swap overlaps. Use end (not left): React Native swaps
  // left/right in RTL. The fixed width gives the pill room for its text; the
  // layer is only as wide as the button and would wrap it.
  toolbarToastItem: {
    position: 'absolute',
    end: 0,
    top: 0,
    bottom: 0,
    width: 200,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});

/**
 * The pages may still be downloading (e.g. a notification opened the
 * Revision screen right after login). The download modal covers the app
 * then, so render an empty background until the store is ready.
 */
const QuranPager: React.FC<QuranPagerProps> = props => {
  const store = useOptionalMushafLocalStoreData();
  if (!store) {
    return <View style={styles.waiting} />;
  }
  return <QuranPagerContent {...props} />;
};

export default QuranPager;
