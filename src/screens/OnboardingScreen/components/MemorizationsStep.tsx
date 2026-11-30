import React from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import Svg, {Path} from 'react-native-svg';
import Typography from '../../../components/shared/Typography';
import Button from '../../../components/shared/Button';
import {SurahDetailsList} from '../../../components';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {spacing} from '../../../styles/spacing';
import {useAppDispatch, useAppSelector} from '../../../store/hooks';
import {
  clearDeleteError,
  selectMemorizationDeleteError,
  selectMemorizationDeleting,
  selectMemorizationRanges,
} from '../../../features/Memorization/memorizationSlice';
import {removeMemorizationRange} from '../../../features/Memorization/memorizationAction';
import type {MemorizationVerseRange} from '../../../types/memorization.types';
import OnboardingLayout from './OnboardingLayout';
import type {StepProps} from './types';

function PlusIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5v14M5 12h14"
        stroke={colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Step 2: the same mushaf selection flow and range list as «محفوظاتي».
 * «لم أبدأ الحفظ بعد» ends onboarding without a plan (a plan needs ranges).
 */
export default function MemorizationsStep({
  steps,
  index,
  onBack,
  onNext,
  onFinish,
}: StepProps) {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<any>();
  const ranges = useAppSelector(selectMemorizationRanges);
  const isDeleting = useAppSelector(selectMemorizationDeleting);
  const deleteError = useAppSelector(selectMemorizationDeleteError);
  const hasRanges = Object.keys(ranges).length > 0;

  const handleDeleteRange = async (
    surah: number,
    range: MemorizationVerseRange,
  ) => {
    const result = await dispatch(
      removeMemorizationRange({surah, from: range.from, to: range.to}),
    );
    return removeMemorizationRange.fulfilled.match(result);
  };

  const openMushaf = () =>
    navigation.navigate('OnboardingMushaf', {initialPage: 1});

  return (
    <OnboardingLayout
      steps={steps}
      index={index}
      onBack={onBack}
      title={t('onboarding.memorizations.title')}
      subtitle={t('onboarding.memorizations.subtitle')}
      footer={
        <>
          <Button
            title={t('onboarding.next')}
            onPress={onNext}
            disabled={!hasRanges}
            fullWidth
          />
          {hasRanges ? null : (
            <Pressable
              onPress={onFinish}
              accessibilityRole="button"
              hitSlop={6}
              style={styles.skip}>
              <Typography
                family="cairo"
                weight="semibold"
                style={styles.skipText}>
                {t('onboarding.memorizations.skip')}
              </Typography>
            </Pressable>
          )}
        </>
      }>
      <Pressable
        style={styles.addButton}
        onPress={openMushaf}
        accessibilityRole="button">
        <PlusIcon />
        <Typography family="cairo" weight="semibold" style={styles.addText}>
          {hasRanges
            ? t('onboarding.memorizations.addMore')
            : t('onboarding.memorizations.add')}
        </Typography>
      </Pressable>

      {hasRanges ? (
        <SurahDetailsList
          surahs={ranges}
          onDeleteRange={handleDeleteRange}
          isDeleting={isDeleting}
          deleteError={deleteError}
          onClearDeleteError={() => dispatch(clearDeleteError())}
          style={styles.list}
        />
      ) : (
        <View style={styles.empty}>
          <Typography family="cairo" color="muted" align="center">
            {t('onboarding.memorizations.empty')}
          </Typography>
        </View>
      )}
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[8],
    height: 50,
    borderRadius: radius.md,
    backgroundColor: 'rgba(196,154,60,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(196,154,60,0.25)',
  },
  addText: {fontSize: 14, color: colors.primary},
  skip: {height: 40, alignItems: 'center', justifyContent: 'center'},
  skipText: {fontSize: 14, color: colors.mutedForeground},
  list: {marginTop: spacing[20]},
  empty: {
    marginTop: spacing[20],
    paddingVertical: spacing[32],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.goldBorderMedium,
  },
});
