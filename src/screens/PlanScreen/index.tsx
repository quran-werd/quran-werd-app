import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  View,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import Typography from '../../components/shared/Typography';
import ScreenTitle from '../../components/shared/ScreenTitle';
import ScreenGlow from '../../components/shared/icons/ScreenGlow';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {spacing} from '../../styles/spacing';
import {useAppDispatch, useAppSelector} from '../../store/hooks';
import {
  fetchRevisionPlan,
  generatePlan,
} from '../../features/RevisionPlan/revisionPlanAction';
import {
  selectRevisionPlan,
  selectRevisionPlanLoading,
  selectRevisionPlanError,
  selectRevisionPlanSaving,
  selectRevisionPlanSaveError,
  clearPlanSaveError,
} from '../../features/RevisionPlan/revisionPlanSlice';
import ErrorBanner from '../../components/shared/ErrorBanner';
import {formatCount} from '../../utils/count.utils';
import {
  calendarDaysToFinish,
  isRevisionDay,
  isSameDay,
  normalizeRevisionDays,
} from '../../utils/revisionDays.utils';
import EmptyState from './components/EmptyState';
import LoadingState from './components/LoadingState';
import CapacityGoalCard from './components/CapacityGoalCard';
import WerdCard from './components/WerdCard';
import CompletedWerdRow from './components/CompletedWerdRow';
import {DEFAULT_CAPACITY} from './hooks/usePlanCapacity';
import type {Werd, CompletedWerd} from '../../services/revisionPlan.service';

type PlanListItem =
  | {kind: 'sectionHeader'; key: string; label: string}
  | {kind: 'completed'; werd: CompletedWerd}
  | {kind: 'incomplete'; werd: Werd; isToday: boolean};

export default function PlanScreen() {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const plan = useAppSelector(selectRevisionPlan);
  const loading = useAppSelector(selectRevisionPlanLoading);
  const loadError = useAppSelector(selectRevisionPlanError);
  const isSaving = useAppSelector(selectRevisionPlanSaving);
  const saveError = useAppSelector(selectRevisionPlanSaveError);
  const insets = useSafeAreaInsets();
  // The list scrolls edge-to-edge behind the transparent status bar. Once it
  // has scrolled, a background-coloured strip covers the status bar so card
  // content (e.g. ayah previews) doesn't draw under the clock and icons.
  const scrollY = useRef(new Animated.Value(0)).current;
  const statusScrimOpacity = scrollY.interpolate({
    inputRange: [0, Math.max(insets.top, 1)],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const [initializing, setInitializing] = useState(true);

  const loadPlan = useCallback(() => {
    dispatch(fetchRevisionPlan());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchRevisionPlan()).finally(() => setInitializing(false));
  }, [dispatch]);

  const handleGenerate = () => {
    if (isSaving) {
      return;
    }
    dispatch(generatePlan({dailyCapacity: DEFAULT_CAPACITY}));
  };

  const completedAwrad = useMemo(() => plan?.completedAwrad ?? [], [plan]);
  const incompleteAwrad = useMemo(() => plan?.incompleteAwrad ?? [], [plan]);

  const revisionDays = useMemo(
    () => normalizeRevisionDays(plan?.revisionDays),
    [plan?.revisionDays],
  );
  // The first werd is "today's" only when today is one of the revision days.
  const todayIsRevisionDay = isRevisionDay(revisionDays);

  const summaryDays = useMemo(() => {
    const last = completedAwrad[completedAwrad.length - 1];
    const todayDone = last
      ? isSameDay(new Date(last.completedAt), new Date())
      : false;
    return calendarDaysToFinish(
      incompleteAwrad.length,
      revisionDays,
      new Date(),
      todayDone,
    );
  }, [completedAwrad, incompleteAwrad.length, revisionDays]);

  const items = useMemo<PlanListItem[]>(() => {
    const list: PlanListItem[] = [];
    if (completedAwrad.length > 0) {
      list.push({
        kind: 'sectionHeader',
        key: 'header-completed',
        label: t('plan.completedSectionLabel'),
      });
      completedAwrad.forEach(werd => list.push({kind: 'completed', werd}));
    }
    if (incompleteAwrad.length > 0) {
      list.push({
        kind: 'sectionHeader',
        key: 'header-incomplete',
        label: t('plan.sectionLabel'),
      });
      incompleteAwrad.forEach((werd, index) =>
        list.push({
          kind: 'incomplete',
          werd,
          isToday: index === 0 && todayIsRevisionDay,
        }),
      );
    }
    return list;
  }, [completedAwrad, incompleteAwrad, todayIsRevisionDay, t]);

  if (initializing) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, {paddingTop: insets.top + spacing[16]}]}>
          <View style={styles.headerRow}>
            <ScreenTitle>{t('plan.title')}</ScreenTitle>
          </View>
        </View>
        <LoadingState />
      </View>
    );
  }

  // A plan document with no awrad at all (e.g. every memorization was deleted
  // after it was generated) has nothing to show — treat it like no plan so
  // the user is pointed at adding memorizations and regenerating.
  const planIsEmpty =
    !plan || (completedAwrad.length === 0 && incompleteAwrad.length === 0);

  if (planIsEmpty) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, {paddingTop: insets.top + spacing[16]}]}>
          <ScreenGlow
            style={styles.ambientGlow}
            width={200}
            height={60}
            stops={[
              {
                id: 'planHeaderGlow',
                cx: '50%',
                cy: '0%',
                rx: '50%',
                ry: '90%',
                opacity: 0.07,
              },
            ]}
          />
          <View style={styles.headerRow}>
            <ScreenTitle>{t('plan.title')}</ScreenTitle>
          </View>
        </View>
        <EmptyState
          onGenerate={handleGenerate}
          onRetry={loadPlan}
          loading={loading || isSaving}
          variant={loadError && !loading ? 'error' : 'empty'}
          errorMessage={loadError}
          actionError={saveError}
          onDismissActionError={() => dispatch(clearPlanSaveError())}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.FlatList
        data={items}
        onScroll={Animated.event(
          [{nativeEvent: {contentOffset: {y: scrollY}}}],
          {useNativeDriver: true},
        )}
        scrollEventThrottle={16}
        keyExtractor={item =>
          item.kind === 'sectionHeader' ? item.key : item.werd._id
        }
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadPlan} />
        }
        ListHeaderComponent={
          <View>
            <View
              style={[styles.header, {paddingTop: insets.top + spacing[16]}]}>
              <ScreenGlow
                style={styles.ambientGlow}
                width={200}
                height={60}
                stops={[
                  {
                    id: 'planHeaderGlow',
                    cx: '50%',
                    cy: '0%',
                    rx: '50%',
                    ry: '90%',
                    opacity: 0.07,
                  },
                ]}
              />
              <View style={styles.headerRow}>
                <ScreenTitle>{t('plan.title')}</ScreenTitle>
                {incompleteAwrad.length > 0 ? (
                  <Typography
                    family="cairo"
                    color="muted"
                    style={styles.werdCountLabel}>
                    {formatCount(t, 'awrad', incompleteAwrad.length)}
                  </Typography>
                ) : null}
              </View>
            </View>

            {/* A failed refresh keeps the last plan on screen but says so. */}
            <ErrorBanner
              message={loading ? null : loadError}
              onRetry={loadPlan}
              style={styles.refreshError}
            />
            <CapacityGoalCard />
          </View>
        }
        renderItem={({item, index}) => {
          if (item.kind === 'sectionHeader') {
            return (
              <Typography family="cairo" style={styles.sectionLabel}>
                {item.label}
              </Typography>
            );
          }
          if (item.kind === 'completed') {
            return (
              <View style={styles.werdCardWrap}>
                <CompletedWerdRow werd={item.werd} />
              </View>
            );
          }
          return (
            <View style={styles.werdCardWrap}>
              <WerdCard
                werd={item.werd}
                isToday={item.isToday}
                completedCount={completedAwrad.length}
                index={index}
              />
            </View>
          );
        }}
        ListFooterComponent={
          incompleteAwrad.length > 0 ? (
            <View style={styles.summaryFooter}>
              <Typography
                family="cairo"
                align="center"
                style={styles.summaryText}>
                {t('plan.summaryDays', {
                  days: formatCount(t, 'days', summaryDays),
                })}
              </Typography>
            </View>
          ) : null
        }
        contentContainerStyle={styles.list}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.statusScrim,
          {height: insets.top, opacity: statusScrimOpacity},
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  refreshError: {
    marginHorizontal: spacing[16],
    marginBottom: spacing[12],
  },
  container: {flex: 1, backgroundColor: colors.background},
  list: {paddingBottom: spacing[24]},
  statusScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[12],
    borderBottomWidth: 1,
    borderBottomColor: colors.goldBorderSubtle,
  },
  ambientGlow: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -100,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  werdCountLabel: {
    fontSize: 11,
  },
  sectionLabel: {
    fontSize: 11,
    color: 'rgba(138,154,184,0.45)',
    letterSpacing: 0.04 * 11,
    paddingHorizontal: spacing[16] + spacing[4],
    paddingTop: spacing[16],
    marginBottom: spacing[8],
  },
  werdCardWrap: {
    paddingHorizontal: spacing[16],
    paddingBottom: spacing[6],
  },
  summaryFooter: {
    marginHorizontal: spacing[16],
    marginTop: spacing[16],
    paddingVertical: spacing[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(138,154,184,0.1)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(138,154,184,0.04)',
  },
  summaryText: {
    fontSize: 12,
    color: 'rgba(138,154,184,0.5)',
  },
});
