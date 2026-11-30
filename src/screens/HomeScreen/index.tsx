import React, {useEffect, useCallback, useState} from 'react';
import {View, StyleSheet, RefreshControl, ScrollView} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import Typography from '../../components/shared/Typography';
import ScreenGlow from '../../components/shared/icons/ScreenGlow';
import {colors} from '../../styles/colors';
import {spacing} from '../../styles/spacing';
import {useAppDispatch, useAppSelector} from '../../store/hooks';
import {fetchCurrentWerd} from '../../features/RevisionSession/revisionSessionAction';
import {
  selectRevisionSessionCurrent,
  selectRevisionSessionError,
  selectRevisionSessionLoading,
} from '../../features/RevisionSession/revisionSessionSlice';
import ErrorBanner from '../../components/shared/ErrorBanner';
import GreetingHeader from './components/GreetingHeader';
import TodayWerdCard from './components/TodayWerdCard';
import NameSheet from './components/NameSheet';

export default function HomeScreen() {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectRevisionSessionLoading);
  const loadError = useAppSelector(selectRevisionSessionError);
  const current = useAppSelector(selectRevisionSessionCurrent);
  const insets = useSafeAreaInsets();
  const [initializing, setInitializing] = useState(true);

  const loadHome = useCallback(() => {
    dispatch(fetchCurrentWerd());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchCurrentWerd()).finally(() => setInitializing(false));
  }, [dispatch]);

  return (
    <View style={styles.container}>
      <ScreenGlow
        style={StyleSheet.absoluteFillObject}
        stops={[
          {
            id: 'homeGlow',
            cx: '50%',
            cy: '0%',
            rx: '60%',
            ry: '50%',
            opacity: 0.07,
          },
        ]}
      />
      <ScrollView
        contentContainerStyle={[styles.content, {paddingTop: insets.top}]}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadHome} />
        }>
        <GreetingHeader />

        <View style={styles.divider} />

        <Typography family="cairo" color="muted" style={styles.werdLabel}>
          {t('home.title')}
        </Typography>

        <ErrorBanner
          message={initializing || loading ? null : loadError}
          onRetry={loadHome}
          style={styles.loadError}
        />
        {/* Without data a failed load would read as "no werd yet"; only the
            error (with retry) is shown then. */}
        {!initializing && loadError && !current ? null : (
          <TodayWerdCard loading={initializing || (loading && !current)} />
        )}
      </ScrollView>
      <NameSheet />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  content: {paddingBottom: spacing[24]},
  divider: {
    height: 1,
    backgroundColor: colors.goldBorderSubtle,
  },
  loadError: {
    marginHorizontal: spacing[20],
    marginBottom: spacing[12],
  },
  werdLabel: {
    fontSize: 14,
    letterSpacing: 0.08 * 14,
    paddingHorizontal: spacing[20],
    marginTop: spacing[16],
    marginBottom: spacing[12],
  },
});
