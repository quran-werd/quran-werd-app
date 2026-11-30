import React from 'react';
import {Pressable, StyleSheet, View, ViewStyle} from 'react-native';
import {useTranslation} from 'react-i18next';
import Svg, {Circle, Path} from 'react-native-svg';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import Typography from '../Typography';

interface ErrorBannerProps {
  /** Localized message; nothing renders when empty. */
  message?: string | null;
  /** Shows a retry action when provided. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Shows a close (×) action when provided. */
  onDismiss?: () => void;
  /** Disables retry while the request is already running again. */
  retrying?: boolean;
  style?: ViewStyle;
}

function AlertIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={colors.destructive} strokeWidth={2} />
      <Path
        d="M12 7.5v5.5M12 16.5v.01"
        stroke={colors.destructive}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Inline error shown wherever a request fails, so every failed action is
 * visible (with the HTTP status) instead of silently resetting the UI.
 */
export default function ErrorBanner({
  message,
  onRetry,
  retryLabel,
  onDismiss,
  retrying = false,
  style,
}: ErrorBannerProps) {
  const {t} = useTranslation();
  if (!message) {
    return null;
  }
  return (
    <View
      style={[styles.banner, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID="error-banner">
      <View style={styles.icon}>
        <AlertIcon />
      </View>
      <View style={styles.body}>
        <Typography family="cairo" color="destructive" style={styles.message}>
          {message}
        </Typography>
        {onRetry ? (
          <Pressable
            onPress={onRetry}
            disabled={retrying}
            hitSlop={8}
            style={[styles.retry, retrying && styles.retryDisabled]}>
            <Typography
              family="cairo"
              weight="semibold"
              color="primary"
              style={styles.retryText}>
              {retrying ? t('common.loading') : retryLabel ?? t('common.retry')}
            </Typography>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          hitSlop={10}
          accessibilityLabel={t('common.close')}
          style={styles.dismiss}>
          <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
            <Path
              d="M6 6l12 12M18 6L6 18"
              stroke={colors.mutedForeground}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: 'rgba(212,24,61,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212,24,61,0.3)',
  },
  icon: {
    marginTop: 3,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  message: {
    fontSize: 13,
    lineHeight: 13 * 1.7,
  },
  retry: {
    alignSelf: 'flex-start',
  },
  retryDisabled: {
    opacity: 0.6,
  },
  retryText: {
    fontSize: 13,
  },
  dismiss: {
    marginTop: 4,
  },
});
