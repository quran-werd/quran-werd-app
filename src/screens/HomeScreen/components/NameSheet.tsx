import React, {useState} from 'react';
import {View, StyleSheet, Pressable} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import BottomSheet from '../../../components/shared/BottomSheet';
import Typography from '../../../components/shared/Typography';
import Button from '../../../components/shared/Button';
import ErrorBanner from '../../../components/shared/ErrorBanner';
import NameFields from '../../ProfileScreen/components/NameFields';
import {colors} from '../../../styles/colors';
import {spacing} from '../../../styles/spacing';
import {useAppDispatch, useAppSelector} from '../../../store/hooks';
import {selectUser} from '../../../features/Auth/authSlice';
import {updateUserName} from '../../../features/Auth/authAction';
import {cleanNamePart, type NameParts} from '../../../utils/userName.utils';

const EMPTY_NAME: NameParts = {firstName: '', lineage: 'bin', fatherName: ''};

// «لاحقاً» hides the sheet for the rest of this app launch only; it comes
// back on the next launch until a first name is saved. Module state resets
// with the JS runtime, and is per user in case of an account switch.
const dismissedThisLaunch = new Set<string>();

/**
 * Asks a signed-in user without a saved first name for their name, over
 * Home. Fields start empty (the Google name is usually in English).
 */
export default function NameSheet() {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const user = useAppSelector(selectUser);
  const [dismissed, setDismissed] = useState(() =>
    user ? dismissedThisLaunch.has(user._id) : false,
  );
  const [parts, setParts] = useState<NameParts>(EMPTY_NAME);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = Boolean(user) && !user?.firstName && !dismissed;
  const firstName = cleanNamePart(parts.firstName);

  const update = (patch: Partial<NameParts>) => {
    setParts(prev => ({...prev, ...patch}));
    setError(null);
  };

  const later = () => {
    if (saving) {
      return;
    }
    if (user) {
      dismissedThisLaunch.add(user._id);
    }
    setDismissed(true);
  };

  const save = async () => {
    if (saving) {
      return;
    }
    if (!firstName) {
      setError(t('profile.firstNameRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    const result = await dispatch(updateUserName(parts));
    setSaving(false);
    // On success the saved first name hides the sheet; Home's greeting and
    // Settings read the same updated user.
    if (!updateUserName.fulfilled.match(result)) {
      setError((result.payload as string) ?? t('errors.updateName'));
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={later}
      title={t('nameSheet.title')}
      avoidKeyboard>
      <View style={[styles.body, {paddingBottom: insets.bottom + spacing[16]}]}>
        <Typography family="cairo" style={styles.subtitle}>
          {t('nameSheet.subtitle')}
        </Typography>
        <NameFields
          parts={parts}
          onChange={update}
          disabled={saving}
          onSubmit={save}
        />
        <Typography family="cairo" style={styles.hint}>
          {t('nameSheet.hint')}
        </Typography>
        <ErrorBanner
          message={error}
          onRetry={firstName ? save : undefined}
          retrying={saving}
          style={styles.error}
        />
        <Button
          title={t('profile.save')}
          onPress={save}
          loading={saving}
          disabled={!firstName}
          fullWidth
          style={styles.save}
        />
        <Pressable
          onPress={later}
          disabled={saving}
          accessibilityRole="button"
          style={styles.later}>
          <Typography family="cairo" weight="semibold" style={styles.laterText}>
            {t('nameSheet.later')}
          </Typography>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: spacing[20]},
  subtitle: {
    fontSize: 13,
    lineHeight: 22,
    color: colors.mutedForeground,
    textAlign: 'center',
    marginBottom: spacing[12],
  },
  hint: {
    fontSize: 11,
    lineHeight: 18,
    color: colors.mutedForeground,
    textAlign: 'center',
    marginTop: spacing[10],
  },
  error: {marginTop: spacing[12]},
  save: {marginTop: spacing[16]},
  later: {height: 44, alignItems: 'center', justifyContent: 'center'},
  laterText: {fontSize: 14, color: colors.mutedForeground},
});
