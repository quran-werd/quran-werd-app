import React, {useMemo} from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Typography from '../../../components/shared/Typography';
import {spacing} from '../../../styles/spacing';
import {getLineHeight, typographyScale} from '../../../styles/typography';
import {useAppSelector} from '../../../store/hooks';
import {selectUser} from '../../../features/Auth/authSlice';
import {toArabicDigits} from '../../../content';
import {
  displayUserName,
  withNameDirection,
} from '../../../utils/userName.utils';

export default function GreetingHeader() {
  const {t, i18n} = useTranslation();
  const user = useAppSelector(selectUser);
  const name = withNameDirection(
    displayUserName(user, lineage => t(`profile.lineage.${lineage}`)),
    i18n.dir() === 'rtl',
  );

  const todayDate = useMemo(
    () =>
      toArabicDigits(
        new Intl.DateTimeFormat('ar', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }).format(new Date()),
      ),
    [],
  );

  return (
    <View style={styles.greetingBlock}>
      <Typography
        variant="body"
        family="cairo"
        color="muted"
        style={styles.dateLabel}>
        {todayDate}
      </Typography>
      {/* Same typeface as the user's name on the Settings card (Cairo Bold). */}
      <Typography
        variant="title"
        family="cairo"
        weight="bold"
        style={styles.amiriLineBox}>
        {t('home.greeting')}،
      </Typography>
      {name ? (
        <Typography
          variant="title"
          family="cairo"
          weight="bold"
          color="primary"
          style={styles.amiriLineBox}>
          {name}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  greetingBlock: {
    paddingHorizontal: spacing[20],
    paddingTop: spacing[24],
    paddingBottom: spacing[8],
  },
  dateLabel: {
    fontSize: 14,
    marginBottom: spacing[4],
  },
  // These lines used Amiri Bold; keep its line box so the switch to Cairo
  // changes only the typeface, not the vertical spacing.
  amiriLineBox: {
    lineHeight: getLineHeight(typographyScale.title, 'amiriBold'),
  },
});
