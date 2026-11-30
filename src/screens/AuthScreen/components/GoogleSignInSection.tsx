import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  LinearTransition,
} from 'react-native-reanimated';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import Typography from '../../../components/shared/Typography';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {clearError, selectAuth} from '../../../features/Auth/authSlice';
import {
  signInWithGoogle,
  signInWithMock,
} from '../../../features/Auth/authAction';
import {useAppDispatch, useAppSelector} from '../../../store/hooks';
import {MOCK_LOGIN_ENABLED} from '../../../services/config';

const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1).factory();

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

function FlaskIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 2h6M10 2v6.5L4.8 18.3a1.8 1.8 0 0 0 1.58 2.7h11.24a1.8 1.8 0 0 0 1.58-2.7L14 8.5V2"
        stroke="#1A1A1A"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.5 14.5h9"
        stroke="#1A1A1A"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SignInButton({
  icon,
  label,
  loading,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{disabled: loading, busy: loading}}
      style={({pressed}) => [
        styles.googleButton,
        pressed && !loading && styles.googleButtonPressed,
      ]}>
      <View
        style={[
          styles.googleButtonContent,
          loading && styles.googleButtonContentHidden,
        ]}
        pointerEvents="none">
        {icon}
        <Typography
          family="cairo"
          weight="semibold"
          style={styles.googleButtonLabel}>
          {label}
        </Typography>
      </View>
      {loading ? (
        <View style={styles.googleButtonSpinner} pointerEvents="none">
          <ActivityIndicator color="#1A1A1A" />
        </View>
      ) : null}
    </Pressable>
  );
}

export default function GoogleSignInSection() {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);
  const isLoading = auth.loading;

  const handleGoogleSignIn = () => {
    if (isLoading) {
      return;
    }
    dispatch(clearError());
    dispatch(signInWithGoogle());
  };

  const handleMockSignIn = () => {
    if (isLoading) {
      return;
    }
    dispatch(clearError());
    dispatch(signInWithMock());
  };

  return (
    <>
      <Animated.View
        entering={FadeIn.duration(500).delay(500)}
        layout={LinearTransition}
        style={styles.dividerRow}>
        <LinearGradient
          colors={['transparent', colors.goldWashStrong]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.dividerLine}
        />
        <Typography family="cairo" style={styles.dividerLabel}>
          {t('auth.journeyLabel')}
        </Typography>
        <LinearGradient
          colors={[colors.goldWashStrong, 'transparent']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.dividerLine}
        />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(550)
          .delay(600)
          .easing(EASE_OUT_EXPO)
          .withInitialValues({transform: [{translateY: 16}]})}
        layout={LinearTransition}>
        {MOCK_LOGIN_ENABLED ? (
          <SignInButton
            icon={<FlaskIcon />}
            label={t('auth.mockSignIn')}
            loading={isLoading}
            onPress={handleMockSignIn}
          />
        ) : (
          <SignInButton
            icon={<GoogleLogo />}
            label={t('auth.googleSignIn')}
            loading={isLoading}
            onPress={handleGoogleSignIn}
          />
        )}
        {auth.error ? (
          <Typography
            variant="caption"
            color="destructive"
            align="center"
            style={styles.errorText}>
            {auth.error}
          </Typography>
        ) : null}
      </Animated.View>

      <Animated.View
        entering={FadeIn.duration(400).delay(750)}
        layout={LinearTransition}>
        <Typography family="cairo" align="center" style={styles.legalNote}>
          {t('auth.legalNote')}
        </Typography>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.goldWashStrong,
  },
  dividerLabel: {
    fontSize: 11,
    color: 'rgba(138,154,184,0.75)',
    letterSpacing: 0.06 * 11,
  },
  googleButton: {
    direction: 'ltr',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  googleButtonContentHidden: {
    opacity: 0,
  },
  googleButtonSpinner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonPressed: {
    backgroundColor: '#F5F5F5',
  },
  googleButtonLabel: {
    fontSize: 15,
    letterSpacing: 0.01 * 15,
    color: '#1A1A1A',
  },
  errorText: {
    marginTop: 12,
  },
  legalNote: {
    fontSize: 11,
    color: 'rgba(138,154,184,0.75)',
    lineHeight: 11 * 1.6,
  },
});
