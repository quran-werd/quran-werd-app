import React, {useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Typography from '../../../components/shared/Typography';
import Button from '../../../components/shared/Button';
import ErrorBanner from '../../../components/shared/ErrorBanner';
import SettingsCard from '../../SettingsScreen/components/SettingsCard';
import NameFields from '../../ProfileScreen/components/NameFields';
import {colors} from '../../../styles/colors';
import {spacing} from '../../../styles/spacing';
import {useAppDispatch, useAppSelector} from '../../../store/hooks';
import {selectUser} from '../../../features/Auth/authSlice';
import {updateUserName} from '../../../features/Auth/authAction';
import {
  type NameParts,
  cleanNamePart,
  namePartsFromUser,
  sameNameParts,
} from '../../../utils/userName.utils';
import OnboardingLayout from './OnboardingLayout';
import type {StepProps} from './types';

const EMPTY_NAME: NameParts = {firstName: '', lineage: 'bin', fatherName: ''};

export default function NameStep({steps, index, onBack, onNext}: StepProps) {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  // Start empty: the Google account name is usually in English. Coming back
  // to this step after saving shows the saved name.
  const [parts, setParts] = useState<NameParts>(() =>
    user?.firstName ? namePartsFromUser(user) : EMPTY_NAME,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = cleanNamePart(parts.firstName);
  const isLast = index === steps.length - 1;

  const update = (patch: Partial<NameParts>) => {
    setParts(prev => ({...prev, ...patch}));
    setError(null);
  };

  const handleNext = async () => {
    if (saving) {
      return;
    }
    if (!firstName) {
      setError(t('profile.firstNameRequired'));
      return;
    }
    if (user?.firstName && sameNameParts(parts, namePartsFromUser(user))) {
      onNext();
      return;
    }
    setSaving(true);
    setError(null);
    const result = await dispatch(updateUserName(parts));
    setSaving(false);
    if (updateUserName.fulfilled.match(result)) {
      onNext();
    } else {
      setError((result.payload as string) ?? t('errors.updateName'));
    }
  };

  return (
    <OnboardingLayout
      steps={steps}
      index={index}
      onBack={onBack}
      title={t('onboarding.name.title')}
      subtitle={t('onboarding.name.subtitle')}
      footer={
        <Button
          title={isLast ? t('onboarding.continue') : t('onboarding.next')}
          onPress={handleNext}
          loading={saving}
          disabled={!firstName}
          fullWidth
        />
      }>
      <SettingsCard>
        <View style={styles.field}>
          <Typography family="cairo" style={styles.label}>
            {t('profile.nameLabel')}
          </Typography>
          <NameFields
            parts={parts}
            onChange={update}
            disabled={saving}
            onSubmit={handleNext}
          />
          <Typography family="cairo" style={styles.hint}>
            {t('onboarding.name.hint')}
          </Typography>
        </View>
      </SettingsCard>
      <ErrorBanner
        message={error}
        onRetry={firstName ? handleNext : undefined}
        retrying={saving}
        style={styles.error}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  field: {
    paddingVertical: spacing[12],
    paddingHorizontal: spacing[16],
    gap: spacing[4],
  },
  label: {fontSize: 12, color: colors.mutedForeground},
  hint: {
    fontSize: 11,
    lineHeight: 18,
    color: colors.mutedForeground,
    marginTop: spacing[10],
    textAlign: 'center',
  },
  error: {marginTop: spacing[16]},
});
