import React, {useEffect, useState, useMemo} from 'react';
import {View, StyleSheet, Pressable, ScrollView, TextInput} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import {useTranslation} from 'react-i18next';
import BottomSheet from '../../shared/BottomSheet';
import Typography from '../../shared/Typography';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {
  totalPagesCount,
  toArabicNumerals,
  toWesternDigits,
} from '../../../content';
import {formatCount} from '../../../utils/count.utils';
import {useMushafLocalStoreData} from '../../../services/mushafLocalStore';

interface JumpSheetProps {
  visible: boolean;
  onClose: () => void;
  onJumpToChapter: (chapterNumber: number) => void;
  onJumpToPage: (pageNumber: number) => void;
}

function SearchIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={11}
        cy={11}
        r={7}
        stroke={colors.mutedForeground}
        strokeWidth={1.5}
      />
      <Path
        d="m20 20-3.5-3.5"
        stroke={colors.mutedForeground}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Bottom sheet component for jumping to a chapter or page
 */
export const JumpSheet: React.FC<JumpSheetProps> = ({
  visible,
  onClose,
  onJumpToChapter,
  onJumpToPage,
}) => {
  const {t} = useTranslation();
  const store = useMushafLocalStoreData();
  const [pageInput, setPageInput] = useState('');
  const [pageError, setPageError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Don't show an old error when the sheet is opened again.
  useEffect(() => {
    if (!visible) {
      setPageError(null);
    }
  }, [visible]);

  const handlePageInputChange = (text: string) => {
    setPageInput(text);
    setPageError(null);
  };

  const chapters = useMemo(
    () => Object.values(store.surahMap).sort((a, b) => a.surah - b.surah),
    [store],
  );

  const handlePageJump = () => {
    const pageNum = parseInt(toWesternDigits(pageInput.trim()), 10);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPagesCount) {
      setPageError(t('memorization.selection.jumpInvalidMessage'));
      return;
    }

    onJumpToPage(pageNum);
    setPageInput('');
    setPageError(null);
  };

  const hasPageInput = pageInput.trim().length > 0;

  const handleChapterPress = (chapterNumber: number) => {
    onJumpToChapter(chapterNumber);
  };

  // Filter chapters based on search query
  const filteredChapters = useMemo(() => {
    if (!searchQuery.trim()) {
      return chapters;
    }

    const query = toWesternDigits(searchQuery.toLowerCase().trim());
    return chapters.filter(
      chapter =>
        chapter.nameArabic.includes(query) ||
        chapter.surah.toString().includes(query),
    );
  }, [chapters, searchQuery]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('memorization.selection.jumpTitle')}
      avoidKeyboard>
      <View style={styles.pageInputSection}>
        <View style={styles.pageInputRow}>
          <TextInput
            style={[styles.pageInput, pageError ? styles.pageInputError : null]}
            value={pageInput}
            onChangeText={handlePageInputChange}
            placeholder={t('memorization.selection.jumpPagePlaceholder')}
            placeholderTextColor={colors.mutedForeground}
            keyboardType="number-pad"
            onSubmitEditing={handlePageJump}
          />
          <Pressable
            style={[styles.goButton, !hasPageInput && styles.goButtonDisabled]}
            disabled={!hasPageInput}
            onPress={handlePageJump}>
            <Typography
              variant="caption"
              family="cairo"
              weight="bold"
              align="center"
              style={
                hasPageInput ? styles.goButtonText : styles.goButtonTextDisabled
              }>
              {t('memorization.selection.go')}
            </Typography>
          </Pressable>
        </View>
        {pageError ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Typography
              variant="caption"
              family="cairo"
              color="destructive"
              style={styles.pageErrorText}>
              {pageError}
            </Typography>
          </View>
        ) : null}
      </View>

      <View style={styles.chaptersSection}>
        <View style={styles.searchInputContainer}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('memorization.selection.searchChapter')}
            placeholderTextColor={colors.mutedForeground}
          />
          <SearchIcon />
        </View>
        <ScrollView
          style={styles.chaptersList}
          contentContainerStyle={styles.chaptersListContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {filteredChapters.map(chapter => {
            const startPage = chapter.startPage;

            return (
              <Pressable
                key={chapter.surah}
                style={styles.chapterItem}
                onPress={() => handleChapterPress(chapter.surah)}>
                <View style={styles.chapterBadge}>
                  <Typography
                    variant="caption"
                    family="cairo"
                    weight="bold"
                    color="primary"
                    align="center">
                    {toArabicNumerals(chapter.surah)}
                  </Typography>
                </View>
                <View style={styles.chapterInfo}>
                  <Typography variant="body" family="amiriBold">
                    {chapter.nameArabic}
                  </Typography>
                  {startPage ? (
                    <Typography variant="caption" color="muted">
                      {formatCount(t, 'verses', chapter.ayahCount)}
                      {' - '}
                      {t('quran.pageShort', {
                        page: toArabicNumerals(startPage),
                      })}
                    </Typography>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  pageInputSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  pageInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    fontSize: 14,
    color: colors.foreground,
    backgroundColor: colors.secondary,
    textAlign: 'right',
  },
  pageInputError: {
    borderColor: colors.destructive,
  },
  pageErrorText: {
    marginTop: 6,
  },
  goButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    justifyContent: 'center',
  },
  goButtonDisabled: {
    backgroundColor: colors.mutedTintMedium,
  },
  goButtonText: {
    color: colors.background,
  },
  goButtonTextDisabled: {
    color: colors.mutedForeground,
  },
  chaptersSection: {
    paddingHorizontal: 20,
    maxHeight: 380,
    flexShrink: 1,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.foreground,
    textAlign: 'right',
  },
  chaptersList: {
    flexGrow: 0,
  },
  chaptersListContent: {
    paddingBottom: 16,
  },
  chapterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.xl,
  },
  chapterBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.goldWashSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterInfo: {
    flex: 1,
  },
});
