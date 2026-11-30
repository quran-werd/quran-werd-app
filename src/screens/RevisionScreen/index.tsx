import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View, ActivityIndicator} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useNavigation, useRoute} from '@react-navigation/native';
import Animated, {useAnimatedStyle, withTiming} from 'react-native-reanimated';
import QuranPager from '../../components/QuranPager';
import Button from '../../components/shared/Button';
import ErrorBanner from '../../components/shared/ErrorBanner';
import {colors} from '../../styles/colors';
import {useAppDispatch, useAppSelector} from '../../store/hooks';
import {
  completeWerd,
  fetchCurrentWerd,
} from '../../features/RevisionSession/revisionSessionAction';
import {
  clearCompleteError,
  selectRevisionSessionCompleteError,
  selectRevisionSessionCompleting,
  selectRevisionSessionCurrent,
  selectRevisionSessionError,
  selectRevisionSessionLoading,
} from '../../features/RevisionSession/revisionSessionSlice';
import {getPageForVerse} from '../../content';

const ACTIONS_VERTICAL_PADDING = 12;
// The CTA button's rendered height: 16 padding on each side plus the 16px
// label's 1.8 line height. Too small and the button overlaps the page.
const ESTIMATED_BUTTON_HEIGHT = 61;

export default function RevisionScreen() {
  const {t} = useTranslation();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useAppDispatch();
  const current = useAppSelector(selectRevisionSessionCurrent);
  const loading = useAppSelector(selectRevisionSessionLoading);
  const loadError = useAppSelector(selectRevisionSessionError);
  const completing = useAppSelector(selectRevisionSessionCompleting);
  const completeError = useAppSelector(selectRevisionSessionCompleteError);
  const [currentPage, setCurrentPage] = useState<number | null>(null);
  const insets = useSafeAreaInsets();

  const paramWerd = useMemo(
    () =>
      route.params?.werdId && route.params?.surah && route.params?.range
        ? {
            _id: route.params.werdId as string,
            surah: route.params.surah as number,
            range: route.params.range as {from: number; to: number},
          }
        : null,
    [route.params?.werdId, route.params?.surah, route.params?.range],
  );

  const werd = paramWerd ?? current?.werd ?? null;
  const werdId = route.params?.werdId || werd?._id;

  useEffect(() => {
    if (!paramWerd && !current) {
      dispatch(fetchCurrentWerd());
    }
  }, [dispatch, paramWerd, current]);

  const startPage = useMemo(
    () => (werd ? getPageForVerse(werd.surah, werd.range.from) : null),
    [werd],
  );
  const lastPage = useMemo(
    () => (werd ? getPageForVerse(werd.surah, werd.range.to) : null),
    [werd],
  );

  const hasReachedWard = useMemo(() => {
    if (!lastPage || currentPage === null) {
      return false;
    }
    return currentPage >= lastPage;
  }, [currentPage, lastPage]);

  const actionsAnimatedStyle = useAnimatedStyle(
    () => ({
      opacity: withTiming(hasReachedWard ? 1 : 0, {duration: 200}),
    }),
    [hasReachedWard],
  );

  const actionsWrapperHeight =
    ESTIMATED_BUTTON_HEIGHT + ACTIONS_VERTICAL_PADDING * 2 + insets.bottom;

  // Clear a stale failure from a previous session when this screen opens.
  useEffect(() => {
    dispatch(clearCompleteError());
  }, [dispatch]);

  const handleComplete = useCallback(async () => {
    if (!werdId || completing) {
      return;
    }
    const result = await dispatch(completeWerd(werdId));
    if (!completeWerd.fulfilled.match(result)) {
      // Stay here; the error banner above the button explains why.
      return;
    }
    // The werd is saved; a failed refresh is shown (with retry) on Home.
    await dispatch(fetchCurrentWerd());
    navigation.navigate('Home');
  }, [dispatch, werdId, completing, navigation]);

  if (!werd || startPage === null) {
    return (
      <View style={styles.loadingContainer}>
        {loadError && !loading ? (
          <ErrorBanner
            message={loadError}
            onRetry={() => dispatch(fetchCurrentWerd())}
            style={styles.loadError}
          />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <QuranPager
        initialPage={startPage}
        fontSize={21}
        showHeader={true}
        selectionMode={false}
        onPageChange={setCurrentPage}
      />
      <View style={[styles.actionsWrapper, {height: actionsWrapperHeight}]}>
        <Animated.View
          pointerEvents={hasReachedWard ? 'auto' : 'none'}
          style={[
            styles.actions,
            {bottom: ACTIONS_VERTICAL_PADDING + insets.bottom},
            actionsAnimatedStyle,
          ]}>
          <ErrorBanner
            message={completeError}
            onDismiss={() => dispatch(clearCompleteError())}
            style={styles.completeError}
          />
          <Button
            title={t('revision.complete')}
            onPress={handleComplete}
            loading={completing}
            disabled={!hasReachedWard}
            fullWidth
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  actionsWrapper: {
    width: '100%',
  },
  actions: {
    position: 'absolute',
    left: 12,
    right: 12,
  },
  loadError: {
    alignSelf: 'stretch',
    marginHorizontal: 16,
  },
  completeError: {
    marginBottom: 8,
    backgroundColor: colors.elevatedCard,
  },
});
