import React, {useMemo} from 'react';
import {View, StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import Typography from '../../../components/shared/Typography';
import ScreenTitle from '../../../components/shared/ScreenTitle';
import {spacing} from '../../../styles/spacing';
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
      <ScreenTitle>{t('home.greeting')}،</ScreenTitle>
      {name ? (
        <Typography variant="title" family="amiriBold" color="primary">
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
});
