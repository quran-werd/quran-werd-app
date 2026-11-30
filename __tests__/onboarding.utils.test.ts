import {needsSetup, onboardingSteps} from '../src/utils/onboarding.utils';

describe('onboardingSteps', () => {
  it('runs every step for a brand-new user', () => {
    expect(
      onboardingSteps({
        hasFirstName: false,
        setupDone: false,
        hasMemorizations: false,
        hasPlan: false,
      }),
    ).toEqual(['name', 'memorizations', 'plan']);
  });

  it('asks an existing user with data only for the name', () => {
    expect(
      onboardingSteps({
        hasFirstName: false,
        setupDone: false,
        hasMemorizations: true,
        hasPlan: true,
      }),
    ).toEqual(['name']);
    expect(
      onboardingSteps({
        hasFirstName: false,
        setupDone: false,
        hasMemorizations: true,
        hasPlan: false,
      }),
    ).toEqual(['name']);
  });

  it('skips everything for a named user with data', () => {
    expect(
      onboardingSteps({
        hasFirstName: true,
        setupDone: false,
        hasMemorizations: true,
        hasPlan: false,
      }),
    ).toEqual([]);
  });

  it('does not repeat setup once finished or skipped on this device', () => {
    expect(onboardingSteps({hasFirstName: true, setupDone: true})).toEqual([]);
    expect(onboardingSteps({hasFirstName: false, setupDone: true})).toEqual([
      'name',
    ]);
  });

  it('offers setup to a named user with no data yet', () => {
    expect(
      needsSetup({
        hasFirstName: true,
        setupDone: false,
        hasMemorizations: false,
        hasPlan: false,
      }),
    ).toBe(true);
    expect(
      onboardingSteps({
        hasFirstName: true,
        setupDone: false,
        hasMemorizations: false,
        hasPlan: false,
      }),
    ).toEqual(['memorizations', 'plan']);
  });
});
