import React, {useState} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  I18nManager,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import ScreenTitle from '../../components/shared/ScreenTitle';
import Typography from '../../components/shared/Typography';
import Button from '../../components/shared/Button';
import SettingsCard from '../SettingsScreen/components/SettingsCard';
import Divider from '../SettingsScreen/components/Divider';
import {colors} from '../../styles/colors';
import {radius} from '../../styles/radius';
import {spacing} from '../../styles/spacing';
import {fontFamilies} from '../../styles/typography';
import {useAppDispatch, useAppSelector} from '../../store/hooks';
import {selectUser} from '../../features/Auth/authSlice';
import {updateUserName} from '../../features/Auth/authAction';
import {
  MAX_NAME_PART_LENGTH,
  type Lineage,
  type NameParts,
  cleanNamePart,
  composeName,
  namePartsFromUser,
  sameNameParts,
  withNameDirection,
} from '../../utils/userName.utils';
import LineageWheel, {WHEEL_ITEM_HEIGHT} from './components/LineageWheel';

// Points "back": left in LTR, right in RTL.
function BackIcon() {
  return (
    <Svg
      width={18}
      height={18}
      viewBox="0 0 16 16"
      fill="none"
      style={I18nManager.isRTL ? styles.flip : undefined}>
      <Path
        d="M10 4L6 8l4 4"
        stroke={colors.foreground}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function ProfileScreen() {
  const {t, i18n} = useTranslation();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const user = useAppSelector(selectUser);

  const [parts, setParts] = useState<NameParts>(() => namePartsFromUser(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = cleanNamePart(parts.firstName);
  const lineageWord = (lineage: Lineage) => t(`profile.lineage.${lineage}`);
  const preview = withNameDirection(
    composeName(parts, lineageWord),
    i18n.dir() === 'rtl',
  );
  // A user who never saved the parts (legacy `name` only) can save the
  // prefilled parts as they are.
  const unchanged =
    Boolean(user?.firstName) && sameNameParts(parts, namePartsFromUser(user));
  const initial = firstName[0] ?? user?.name?.trim()?.[0] ?? 'و';

  const update = (patch: Partial<NameParts>) => {
    setParts(prev => ({...prev, ...patch}));
    setError(null);
  };

  const handleSave = async () => {
    if (!firstName) {
      setError(t('profile.firstNameRequired'));
      return;
    }
    setSaving(true);
    const result = await dispatch(updateUserName(parts));
    setSaving(false);
    if (updateUserName.fulfilled.match(result)) {
      navigation.goBack();
    } else {
      setError((result.payload as string) ?? null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, {paddingTop: insets.top + spacing[12]}]}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={styles.backButton}>
          <BackIcon />
        </Pressable>
        <ScreenTitle>{t('profile.title')}</ScreenTitle>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.avatarWrap}>
          <LinearGradient
            colors={['rgba(196,154,60,0.25)', 'rgba(196,154,60,0.08)']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.avatar}>
            <Typography
              family="cairo"
              weight="bold"
              color="primary"
              style={styles.avatarInitial}>
              {initial}
            </Typography>
          </LinearGradient>
        </View>

        <SettingsCard>
          <View style={styles.field}>
            <Typography family="cairo" style={styles.fieldLabel}>
              {t('profile.nameLabel')}
            </Typography>
            {/* Reads in order: first name, بن/بنت, father's name. */}
            <View style={styles.nameRow}>
              <TextInput
                value={parts.firstName}
                onChangeText={value => update({firstName: value})}
                placeholder={t('profile.firstNamePlaceholder')}
                placeholderTextColor={colors.mutedForeground}
                maxLength={MAX_NAME_PART_LENGTH}
                autoCapitalize="words"
                returnKeyType="next"
                editable={!saving}
                selectionColor={colors.primary}
                accessibilityLabel={t('profile.firstNamePlaceholder')}
                style={[styles.input, styles.nameInput]}
              />
              <LineageWheel
                value={parts.lineage}
                onChange={lineage => update({lineage})}
                disabled={saving}
              />
              <TextInput
                value={parts.fatherName}
                onChangeText={value => update({fatherName: value})}
                placeholder={t('profile.fatherNamePlaceholder')}
                placeholderTextColor={colors.mutedForeground}
                maxLength={MAX_NAME_PART_LENGTH}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={handleSave}
                editable={!saving}
                selectionColor={colors.primary}
                accessibilityLabel={t('profile.fatherNamePlaceholder')}
                style={[styles.input, styles.nameInput]}
              />
            </View>
            <Typography
              family="amiriBold"
              color="primary"
              align="center"
              style={styles.namePreview}>
              {preview || ' '}
            </Typography>
          </View>
          <Divider />
          <View style={styles.field}>
            <Typography family="cairo" style={styles.fieldLabel}>
              {t('profile.emailLabel')}
            </Typography>
            <Typography family="cairo" color="muted" style={styles.email}>
              {user?.email}
            </Typography>
          </View>
        </SettingsCard>

        {error ? (
          <Typography
            variant="caption"
            color="destructive"
            align="center"
            style={styles.error}>
            {error}
          </Typography>
        ) : null}

        <Button
          title={t('profile.save')}
          onPress={handleSave}
          loading={saving}
          disabled={unchanged || !firstName}
          fullWidth
          style={styles.saveButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    paddingBottom: spacing[10],
    paddingHorizontal: spacing[20],
    borderBottomWidth: 1,
    borderBottomColor: colors.goldBorderSubtle,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mutedTintFaint,
  },
  flip: {
    transform: [{scaleX: -1}],
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: spacing[16],
    paddingBottom: spacing[48],
  },
  avatarWrap: {
    alignItems: 'center',
    marginTop: spacing[28],
    marginBottom: spacing[24],
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(196,154,60,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 34,
    lineHeight: 44,
  },
  field: {
    paddingVertical: spacing[12],
    paddingHorizontal: spacing[16],
    gap: spacing[4],
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  input: {
    fontFamily: fontFamilies.cairo.semibold,
    fontSize: 16,
    color: colors.foreground,
    paddingVertical: spacing[6],
    paddingHorizontal: spacing[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.goldBorderStrong,
    backgroundColor: colors.insetSubCard,
    textAlign: I18nManager.isRTL ? 'right' : 'left',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginTop: spacing[4],
  },
  nameInput: {
    flex: 1,
    minWidth: 0,
    height: WHEEL_ITEM_HEIGHT,
    paddingVertical: 0,
    textAlign: 'center',
  },
  namePreview: {
    fontSize: 18,
    lineHeight: 30,
    marginTop: spacing[2],
  },
  email: {
    fontSize: 14,
  },
  error: {
    marginTop: spacing[12],
  },
  saveButton: {
    marginTop: spacing[24],
  },
});
