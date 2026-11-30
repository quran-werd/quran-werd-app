import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import Typography from '../../../components/shared/Typography';
import ScreenGlow from '../../../components/shared/icons/ScreenGlow';
import {colors} from '../../../styles/colors';
import {spacing} from '../../../styles/spacing';
import {toArabicNumerals} from '../../../content';
import type {OnboardingStep} from '../../../utils/onboarding.utils';

interface OnboardingLayoutProps {
  steps: OnboardingStep[];
  index: number;
  onBack?: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

/**
 * Shared chrome for the first-login steps: «الخطوة ١ من ٣» with a segmented
 * progress bar (only when there is more than one step), «رجوع», a title,
 * the step's content and a pinned footer for its buttons.
 */
export default function OnboardingLayout({
  steps,
  index,
  onBack,
  title,
  subtitle,
  children,
  footer,
}: OnboardingLayoutProps) {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const multiStep = steps.length > 1;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenGlow
        style={StyleSheet.absoluteFillObject}
        stops={[
          {
            id: 'onboardingGlow',
            cx: '50%',
            cy: '0%',
            rx: '70%',
            ry: '30%',
            opacity: 0.06,
          },
        ]}
      />
      <View style={[styles.header, {paddingTop: insets.top + spacing[16]}]}>
        <View style={styles.headerTop}>
          {multiStep ? (
            <Typography family="cairo" style={styles.stepText}>
              {t('onboarding.stepOf', {
                current: toArabicNumerals(index + 1),
                total: toArabicNumerals(steps.length),
              })}
            </Typography>
          ) : (
            <View />
          )}
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button">
              <Typography
                family="cairo"
                weight="semibold"
                style={styles.backText}>
                {t('onboarding.back')}
              </Typography>
            </Pressable>
          ) : null}
        </View>
        {multiStep ? (
          <View style={styles.segments}>
            {steps.map((step, i) => (
              <View key={step} style={styles.segmentCol}>
                <View
                  style={[styles.segment, i <= index && styles.segmentOn]}
                />
                <Typography
                  family="cairo"
                  weight={i === index ? 'bold' : 'regular'}
                  style={[
                    styles.segmentLabel,
                    i === index && styles.segmentLabelOn,
                  ]}>
                  {t(`onboarding.steps.${step}`)}
                </Typography>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Typography family="amiriBold" style={styles.title}>
          {title}
        </Typography>
        {subtitle ? (
          <Typography family="cairo" style={styles.subtitle}>
            {subtitle}
          </Typography>
        ) : null}
        {children}
      </ScrollView>

      <View
        style={[styles.footer, {paddingBottom: insets.bottom + spacing[16]}]}>
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  header: {paddingHorizontal: spacing[20], gap: spacing[12]},
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 24,
  },
  stepText: {fontSize: 13, color: colors.mutedForeground},
  backText: {fontSize: 14, color: colors.primary},
  segments: {flexDirection: 'row', gap: spacing[6]},
  segmentCol: {flex: 1, gap: spacing[6]},
  segment: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.mutedTintMedium,
  },
  segmentOn: {backgroundColor: colors.primary},
  segmentLabel: {fontSize: 11, color: colors.mutedForeground},
  segmentLabelOn: {color: colors.primary},
  body: {flex: 1},
  bodyContent: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[24],
    paddingBottom: spacing[24],
  },
  title: {fontSize: 28, lineHeight: 44, color: colors.foreground},
  subtitle: {
    fontSize: 13,
    lineHeight: 22,
    color: colors.mutedForeground,
    marginBottom: spacing[20],
  },
  footer: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[12],
    gap: spacing[8],
  },
});
