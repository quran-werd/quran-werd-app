import React from 'react';
import {View, Pressable, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../navigation';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import Typography from '../../../components/shared/Typography';
import SettingsCard from './SettingsCard';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {spacing} from '../../../styles/spacing';
import type {User} from '../../../services/auth.service';
import {
  displayUserName,
  withNameDirection,
} from '../../../utils/userName.utils';

function ChevronLeftIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 16 16" fill="none">
      <Path
        d="M10 4L6 8l4 4"
        stroke={colors.mutedForeground}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

interface UserCardProps {
  user: User | null;
}

export default function UserCard({user}: UserCardProps) {
  const {t, i18n} = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const name = withNameDirection(
    displayUserName(user, lineage => t(`profile.lineage.${lineage}`)),
    i18n.dir() === 'rtl',
  );
  const initial = name.replace('\u200F', '').trim()[0] ?? 'و';

  return (
    <SettingsCard style={styles.userCard}>
      <Pressable
        onPress={() => navigation.navigate('Profile')}
        style={styles.userRow}>
        <LinearGradient
          colors={['rgba(196,154,60,0.25)', 'rgba(196,154,60,0.08)']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.avatar}>
          <Typography
            family="cairo"
            weight="bold"
            color="primary"
            variant="subtitle">
            {initial}
          </Typography>
        </LinearGradient>
        <View style={styles.userTextWrap}>
          <Typography family="cairo" weight="bold" variant="body">
            {name}
          </Typography>
          <Typography family="cairo" color="muted" variant="caption">
            {t('settings.editProfile')}
          </Typography>
        </View>
        <ChevronLeftIcon />
      </Pressable>
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  userCard: {
    marginTop: spacing[18],
    marginBottom: spacing[4],
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[14],
    padding: spacing[16],
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(196,154,60,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userTextWrap: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
  },
  userSublabel: {
    fontSize: 12,
    color: '',
  },
});
