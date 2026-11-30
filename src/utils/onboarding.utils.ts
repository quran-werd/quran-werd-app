/**
 * First-login onboarding: which steps a signed-in user still needs.
 *
 * - No first name saved → the name step (required, also for existing users).
 * - No memorizations and no revision plan → memorizations + plan steps,
 *   unless this device already finished or skipped them for the user.
 */
export type OnboardingStep = 'name' | 'memorizations' | 'plan';

export interface OnboardingFacts {
  hasFirstName: boolean;
  /** Setup already finished/skipped on this device. */
  setupDone: boolean;
  /** Unknown (not loaded) when setupDone is true. */
  hasMemorizations?: boolean;
  hasPlan?: boolean;
}

export function needsSetup(facts: OnboardingFacts): boolean {
  return !facts.setupDone && !facts.hasMemorizations && !facts.hasPlan;
}

export function onboardingSteps(facts: OnboardingFacts): OnboardingStep[] {
  const steps: OnboardingStep[] = [];
  if (!facts.hasFirstName) {
    steps.push('name');
  }
  if (needsSetup(facts)) {
    steps.push('memorizations', 'plan');
  }
  return steps;
}
