import type {OnboardingStep} from '../../../utils/onboarding.utils';

export interface StepProps {
  steps: OnboardingStep[];
  index: number;
  /** Absent on the first step. */
  onBack?: () => void;
  onNext: () => void;
  /** Ends onboarding (finish, or skip the remaining steps). */
  onFinish: () => void;
}
