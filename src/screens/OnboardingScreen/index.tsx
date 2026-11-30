import React, {useCallback, useState} from 'react';
import {BackHandler} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {OnboardingStep} from '../../utils/onboarding.utils';
import NameStep from './components/NameStep';
import MemorizationsStep from './components/MemorizationsStep';
import PlanStep from './components/PlanStep';
import type {StepProps} from './components/types';

const STEP_COMPONENTS: Record<
  OnboardingStep,
  React.ComponentType<StepProps>
> = {
  name: NameStep,
  memorizations: MemorizationsStep,
  plan: PlanStep,
};

interface OnboardingScreenProps {
  steps: OnboardingStep[];
  onDone: () => void;
}

/** First-login setup: name → memorizations → revision plan (as needed). */
export default function OnboardingScreen({
  steps,
  onDone,
}: OnboardingScreenProps) {
  const [index, setIndex] = useState(0);

  const goBack = () => setIndex(i => Math.max(0, i - 1));
  const goNext = () => {
    if (index >= steps.length - 1) {
      onDone();
    } else {
      setIndex(index + 1);
    }
  };

  // Android back goes to the previous step instead of leaving the app —
  // only while this screen is focused, so the mushaf screen pushed from the
  // memorizations step still closes normally.
  useFocusEffect(
    useCallback(() => {
      if (index === 0) {
        return;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setIndex(i => Math.max(0, i - 1));
        return true;
      });
      return () => sub.remove();
    }, [index]),
  );

  const Step = STEP_COMPONENTS[steps[index]];
  return (
    <Step
      key={steps[index]}
      steps={steps}
      index={index}
      onBack={index > 0 ? goBack : undefined}
      onNext={goNext}
      onFinish={onDone}
    />
  );
}
