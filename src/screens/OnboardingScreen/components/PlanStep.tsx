import React, {useCallback, useState} from 'react';
import {StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Button from '../../../components/shared/Button';
import ErrorBanner from '../../../components/shared/ErrorBanner';
import CapacityGoalCard, {
  type CapacitySettings,
} from '../../PlanScreen/components/CapacityGoalCard';
import {spacing} from '../../../styles/spacing';
import {useAppDispatch} from '../../../store/hooks';
import {generatePlan} from '../../../features/RevisionPlan/revisionPlanAction';
import OnboardingLayout from './OnboardingLayout';
import type {StepProps} from './types';

/** Step 3: the Plan screen's pages/day + days card, then create the plan. */
export default function PlanStep({steps, index, onBack, onFinish}: StepProps) {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const [settings, setSettings] = useState<CapacitySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSettingsChange = useCallback((next: CapacitySettings) => {
    setSettings(next);
    setError(null);
  }, []);

  const handleCreate = async () => {
    if (saving || !settings) {
      return;
    }
    if (settings.dailyCapacity < 1) {
      setError(t('onboarding.plan.capacityRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    const result = await dispatch(generatePlan(settings));
    setSaving(false);
    if (generatePlan.fulfilled.match(result)) {
      onFinish();
    } else {
      setError((result.payload as string) ?? t('errors.generatePlan'));
    }
  };

  const canRetry = Boolean(settings && settings.dailyCapacity > 0);

  return (
    <OnboardingLayout
      steps={steps}
      index={index}
      onBack={saving ? undefined : onBack}
      title={t('onboarding.plan.title')}
      subtitle={t('onboarding.plan.subtitle')}
      footer={
        <Button
          title={t('onboarding.plan.create')}
          onPress={handleCreate}
          loading={saving}
          disabled={!settings || settings.dailyCapacity < 1}
          fullWidth
        />
      }>
      <CapacityGoalCard
        mode="setup"
        onSettingsChange={handleSettingsChange}
        style={styles.card}
      />
      <ErrorBanner
        message={error}
        onRetry={canRetry ? handleCreate : undefined}
        retrying={saving}
        style={styles.error}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  card: {marginHorizontal: 0, marginTop: 0},
  error: {marginTop: spacing[16]},
});
