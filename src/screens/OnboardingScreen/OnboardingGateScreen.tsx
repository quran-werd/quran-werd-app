import React from 'react';
import {View, StyleSheet, ActivityIndicator} from 'react-native';
import {useTranslation} from 'react-i18next';
import Typography from '../../components/shared/Typography';
import ErrorBanner from '../../components/shared/ErrorBanner';
import {colors} from '../../styles/colors';
import {spacing} from '../../styles/spacing';

interface OnboardingGateScreenProps {
  error?: string | null;
  onRetry?: () => void;
}

/** Shown while the app checks whether a signed-in user needs setup. */
export default function OnboardingGateScreen({
  error,
  onRetry,
}: OnboardingGateScreenProps) {
  const {t} = useTranslation();
  return (
    <View style={styles.container}>
      {error ? (
        <ErrorBanner message={error} onRetry={onRetry} style={styles.error} />
      ) : (
        <>
          <ActivityIndicator color={colors.primary} />
          <Typography family="cairo" color="muted" style={styles.text}>
            {t('onboarding.checking')}
          </Typography>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[20],
    gap: spacing[12],
  },
  text: {fontSize: 13},
  error: {alignSelf: 'stretch'},
});
