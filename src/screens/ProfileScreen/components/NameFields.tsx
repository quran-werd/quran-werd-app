import React from 'react';
import {View, StyleSheet, TextInput} from 'react-native';
import {useTranslation} from 'react-i18next';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {spacing} from '../../../styles/spacing';
import {fontFamilies} from '../../../styles/typography';
import {
  MAX_NAME_PART_LENGTH,
  type NameParts,
} from '../../../utils/userName.utils';
import LineageWheel, {WHEEL_ITEM_HEIGHT} from './LineageWheel';

interface NameFieldsProps {
  parts: NameParts;
  onChange: (patch: Partial<NameParts>) => void;
  disabled?: boolean;
  onSubmit?: () => void;
}

/**
 * «الاسم الأول» «بن/بنت» «اسم الأب» — shared by the profile screen and the
 * first-login name step. Reads in order: first name, بن/بنت, father's name.
 */
export default function NameFields({
  parts,
  onChange,
  disabled = false,
  onSubmit,
}: NameFieldsProps) {
  const {t} = useTranslation();
  return (
    <View style={styles.nameRow}>
      <TextInput
        value={parts.firstName}
        onChangeText={value => onChange({firstName: value})}
        placeholder={t('profile.firstNamePlaceholder')}
        placeholderTextColor={colors.mutedForeground}
        maxLength={MAX_NAME_PART_LENGTH}
        autoCapitalize="words"
        returnKeyType="next"
        editable={!disabled}
        selectionColor={colors.primary}
        accessibilityLabel={t('profile.firstNamePlaceholder')}
        style={styles.input}
      />
      <LineageWheel
        value={parts.lineage}
        onChange={lineage => onChange({lineage})}
        disabled={disabled}
      />
      <TextInput
        value={parts.fatherName}
        onChangeText={value => onChange({fatherName: value})}
        placeholder={t('profile.fatherNamePlaceholder')}
        placeholderTextColor={colors.mutedForeground}
        maxLength={MAX_NAME_PART_LENGTH}
        autoCapitalize="words"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        editable={!disabled}
        selectionColor={colors.primary}
        accessibilityLabel={t('profile.fatherNamePlaceholder')}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginTop: spacing[4],
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: WHEEL_ITEM_HEIGHT,
    fontFamily: fontFamilies.cairo.semibold,
    fontSize: 16,
    color: colors.foreground,
    paddingTop: 0,
    // Cairo's letters sit ~2pt below the middle of its line; this lifts a
    // name to the middle of the field, level with «بن» / «بنت».
    paddingBottom: 4,
    paddingHorizontal: spacing[12],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.goldBorderStrong,
    backgroundColor: colors.insetSubCard,
    textAlign: 'center',
  },
});
