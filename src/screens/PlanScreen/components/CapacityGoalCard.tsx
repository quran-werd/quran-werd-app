import React, {useEffect} from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Line, Circle} from 'react-native-svg';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import Typography from '../../../components/shared/Typography';
import ErrorBanner from '../../../components/shared/ErrorBanner';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {spacing} from '../../../styles/spacing';
import {usePlanCapacity} from '../hooks/usePlanCapacity';
import {toArabicNumerals} from '../../../content';
import {cairoOpticalOffsetY} from '../../../utils/cairoOptical.utils';

const DAY_INDEXES = [6, 0, 1, 2, 3, 4, 5]; // Sat..Fri, matching س ح ن ث ر خ ج

// The «٧ صفحة / أسبوع» label and the day letters are centred by their Cairo
// line boxes, which sit the visible Arabic letters ~1-2dp low next to the
// round day buttons. Shift both so the letters' visual middle is on centre.
const PER_DAY_LABEL_SIZE = 9;
const DAY_LETTER_SIZE = 10;
const DAY_TEXT_LINE_HEIGHT = 20;
// The capacity field and the «تحديث الخطة» button share one height.
const FIELD_HEIGHT = 50;

function FilterIcon({color}: {color: string}) {
  return (
    <Svg width={13} height={13} viewBox="0 0 16 16" fill="none">
      <Line
        x1={2}
        y1={4}
        x2={14}
        y2={4}
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Line
        x1={2}
        y1={8}
        x2={14}
        y2={8}
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Line
        x1={2}
        y1={12}
        x2={14}
        y2={12}
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Circle cx={10} cy={4} r={2} fill={color} />
      <Circle cx={5} cy={8} r={2} fill={color} />
      <Circle cx={10} cy={12} r={2} fill={color} />
    </Svg>
  );
}

export type CapacitySettings = {dailyCapacity: number; revisionDays: number[]};

interface CapacityGoalCardProps {
  /**
   * 'update' (Plan screen) saves through its own «تحديث الخطة» button.
   * 'setup' (first-login onboarding) has no button: the days are shown open
   * and the chosen values are reported through onSettingsChange so the
   * screen can create the plan with them.
   */
  mode?: 'update' | 'setup';
  onSettingsChange?: (settings: CapacitySettings) => void;
  style?: StyleProp<ViewStyle>;
}

export default function CapacityGoalCard({
  mode = 'update',
  onSettingsChange,
  style,
}: CapacityGoalCardProps = {}) {
  const {t} = useTranslation();
  const isSetup = mode === 'setup';
  const {
    daysOpen,
    toggleDays,
    activeDays,
    toggleDay,
    displayValue,
    justSaved,
    error,
    isSaving,
    dismissError,
    weeklyLabel,
    handleCapacityChange,
    handleUpdateCapacity,
    pagesPerDay,
  } = usePlanCapacity({initialDaysOpen: isSetup});

  const daysKey = Array.from(activeDays)
    .sort((a, b) => a - b)
    .join(',');
  useEffect(() => {
    onSettingsChange?.({
      dailyCapacity: pagesPerDay,
      revisionDays: daysKey.split(',').map(Number),
    });
  }, [onSettingsChange, pagesPerDay, daysKey]);

  return (
    <Animated.View layout={LinearTransition} style={[styles.goalCard, style]}>
      <LinearGradient
        colors={['transparent', colors.primary, 'transparent']}
        locations={[0, 0.4, 1]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={styles.goalCardTopBar}
      />
      <View style={styles.goalCardBody}>
        <View style={styles.goalCardRow}>
          <View
            style={[
              styles.capacityInputWrap,
              {
                borderColor: daysOpen
                  ? 'rgba(196,154,60,0.35)'
                  : 'rgba(196,154,60,0.2)',
              },
            ]}>
            {/* One field: the number, its unit, then (after a thin divider)
                the days toggle icon at the field's end. Tapping the unit or
                the icon toggles the day picker, as the old pill did. */}
            <TextInput
              style={styles.capacityInput}
              value={toArabicNumerals(displayValue)}
              onChangeText={handleCapacityChange}
              keyboardType="number-pad"
            />
            <Pressable
              onPress={toggleDays}
              accessibilityRole="button"
              accessibilityState={{expanded: daysOpen}}
              style={styles.fieldToggle}>
              <Typography family="cairo" style={styles.unitLabel}>
                {t('plan.modeDaily')}
              </Typography>
              <View style={styles.fieldSpacer} />
              <View style={styles.fieldDivider} />
              <View
                style={[
                  styles.fieldIconCell,
                  daysOpen && styles.fieldIconCellActive,
                ]}>
                <FilterIcon
                  color={daysOpen ? colors.primary : 'rgba(196,154,60,0.75)'}
                />
              </View>
            </Pressable>
          </View>
          {isSetup ? null : (
            <Pressable
              onPress={handleUpdateCapacity}
              disabled={isSaving}
              accessibilityState={{busy: isSaving, disabled: isSaving}}
              style={[
                styles.updateButton,
                justSaved && styles.updateButtonSaved,
                isSaving && styles.updateButtonBusy,
              ]}>
              {justSaved ? (
                <Typography
                  variant="caption"
                  family="cairo"
                  weight="bold"
                  style={[styles.updateButtonTextSaved, {fontSize: 11}]}>
                  {t('plan.updated')}
                </Typography>
              ) : (
                <LinearGradient
                  colors={[colors.primaryHighlight, colors.primary]}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.updateButtonGradient}>
                  {isSaving ? (
                    <ActivityIndicator size="small" color={colors.background} />
                  ) : (
                    <Typography
                      variant="caption"
                      family="cairo"
                      weight="bold"
                      style={[styles.updateButtonText, {fontSize: 11}]}>
                      {t('plan.updateCapacity')}
                    </Typography>
                  )}
                </LinearGradient>
              )}
            </Pressable>
          )}
        </View>

        {daysOpen ? (
          <Animated.View
            entering={FadeIn.duration(250)}
            exiting={FadeOut.duration(250)}
            layout={LinearTransition}
            style={styles.dayPickerWrap}>
            <LinearGradient
              colors={['transparent', 'rgba(196,154,60,0.15)', 'transparent']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.dayPickerSeparator}
            />
            <View style={styles.dayPickerRow}>
              <Typography
                family="cairo"
                weight="bold"
                style={styles.perDayLabel}>
                {t('plan.weeklyTotal', {pages: weeklyLabel})}
              </Typography>
              <View style={styles.dayButtonsRow}>
                {DAY_INDEXES.map((dayIndex, i) => {
                  const active = activeDays.has(dayIndex);
                  const label = (
                    t('plan.dayLabels', {returnObjects: true}) as string[]
                  )[i];
                  return (
                    <Pressable
                      key={dayIndex}
                      onPress={() => toggleDay(dayIndex)}
                      style={[
                        styles.dayButton,
                        active
                          ? styles.dayButtonActive
                          : styles.dayButtonInactive,
                      ]}>
                      {active ? (
                        <LinearGradient
                          colors={[colors.primaryHighlight, colors.primary]}
                          style={StyleSheet.absoluteFillObject}
                          start={{x: 0, y: 0}}
                          end={{x: 1, y: 1}}
                        />
                      ) : null}
                      <Typography
                        family="cairo"
                        weight="bold"
                        style={{
                          ...styles.dayLetter,
                          color: active
                            ? colors.background
                            : colors.mutedForeground,
                        }}>
                        {label}
                      </Typography>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Animated.View>
        ) : null}

        {isSetup ? null : (
          <ErrorBanner message={error} onDismiss={dismissError} />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  goalCard: {
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.goldWashStrong,
    marginHorizontal: spacing[16],
    marginTop: spacing[12],
    overflow: 'hidden',
  },
  goalCardTopBar: {
    height: 2,
    width: '100%',
  },
  goalCardBody: {
    paddingVertical: spacing[8] - 1,
    paddingHorizontal: spacing[10],
    gap: spacing[8],
  },
  goalCardRow: {
    flexDirection: 'row',
    gap: spacing[10],
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  capacityInputWrap: {
    flex: 1,
    height: FIELD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing[12],
    borderRadius: radius.xxs,
    backgroundColor: 'rgba(8,14,24,0.7)',
    borderWidth: 1,
    overflow: 'hidden',
  },
  capacityInput: {
    minWidth: 22,
    height: '100%',
    fontSize: 17,
    fontWeight: '700',
    color: colors.foreground,
    textAlign: 'center',
    padding: 0,
  },
  fieldToggle: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  unitLabel: {
    fontSize: 12,
    lineHeight: 20,
    marginStart: spacing[8],
    color: colors.mutedForeground,
  },
  fieldSpacer: {
    flex: 1,
  },
  fieldDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(196,154,60,0.2)',
  },
  fieldIconCell: {
    width: 46,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldIconCellActive: {
    backgroundColor: 'rgba(196,154,60,0.1)',
  },
  updateButton: {
    borderRadius: radius.xxs,
    overflow: 'hidden',
    flexShrink: 0,
    shadowColor: colors.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  updateButtonGradient: {
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing[14],
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateButtonBusy: {
    opacity: 0.7,
  },
  updateButtonSaved: {
    // The base button's Android elevation/shadow shows through a translucent
    // fill as a dark inner box, so the saved state drops it.
    elevation: 0,
    shadowOpacity: 0,
    backgroundColor: 'rgba(61,166,90,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(61,166,90,0.35)',
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing[14],
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateButtonText: {
    color: colors.background,
  },
  updateButtonTextSaved: {
    color: colors.mergeSuccess,
  },
  dayPickerWrap: {
    paddingTop: spacing[6],
  },
  dayPickerSeparator: {
    height: 1,
    marginBottom: spacing[6],
  },
  dayPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayButtonsRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 3,
    paddingVertical: spacing[2],
  },
  dayButton: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  dayButtonActive: {
    borderColor: 'rgba(196,154,60,0.5)',
  },
  dayButtonInactive: {
    backgroundColor: colors.mutedTintFaint,
    borderColor: colors.mutedBorderSubtle,
  },
  perDayLabel: {
    fontSize: PER_DAY_LABEL_SIZE,
    lineHeight: DAY_TEXT_LINE_HEIGHT,
    color: colors.primary,
    flexShrink: 0,
    transform: [
      {
        translateY: cairoOpticalOffsetY(
          PER_DAY_LABEL_SIZE,
          DAY_TEXT_LINE_HEIGHT,
        ),
      },
    ],
  },
  dayLetter: {
    fontSize: DAY_LETTER_SIZE,
    lineHeight: DAY_TEXT_LINE_HEIGHT,
    transform: [
      {
        translateY: cairoOpticalOffsetY(DAY_LETTER_SIZE, DAY_TEXT_LINE_HEIGHT),
      },
    ],
  },
});
