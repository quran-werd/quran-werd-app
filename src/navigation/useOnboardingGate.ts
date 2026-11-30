import {useCallback, useEffect, useRef, useState} from 'react';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {selectIsAuthenticated, selectUser} from '../features/Auth/authSlice';
import {fetchMemorizations} from '../features/Memorization/memorizationAction';
import {fetchRevisionPlan} from '../features/RevisionPlan/revisionPlanAction';
import {
  isOnboardingDone,
  markOnboardingDone,
} from '../utils/storage/onboarding.storage';
import {type OnboardingStep, onboardingSteps} from '../utils/onboarding.utils';
import i18n from '../i18n';

export type OnboardingGate =
  | {status: 'checking'}
  | {status: 'error'; message: string; retry: () => void}
  | {status: 'ready'; steps: OnboardingStep[]; finish: () => void};

/**
 * Decides, once per signed-in user, which first-login steps to show. Uses
 * only data the app already loads: the user's saved first name, their
 * memorizations and their revision plan, plus a per-device "done" flag so a
 * user who skipped setup is not asked again.
 */
export function useOnboardingGate(): OnboardingGate {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectUser);
  const userId = isAuthenticated ? user?._id : undefined;
  // Read the latest name without re-running the check when it is saved.
  const hasFirstNameRef = useRef(Boolean(user?.firstName));
  hasFirstNameRef.current = Boolean(user?.firstName);

  // Tagged with the user it was computed for, so a different account never
  // sees the previous account's result while its own check runs.
  const [state, setState] = useState<
    | {status: 'checking'; userId?: string}
    | {status: 'error'; userId: string; message: string}
    | {status: 'ready'; userId: string; steps: OnboardingStep[]}
  >({status: 'checking'});

  const check = useCallback(async () => {
    if (!userId) {
      return;
    }
    setState({status: 'checking', userId});
    const hasFirstName = hasFirstNameRef.current;
    if (await isOnboardingDone(userId)) {
      setState({
        status: 'ready',
        userId,
        steps: onboardingSteps({hasFirstName, setupDone: true}),
      });
      return;
    }
    try {
      const [ranges, plan] = await Promise.all([
        dispatch(fetchMemorizations()).unwrap(),
        dispatch(fetchRevisionPlan()).unwrap(),
      ]);
      const facts = {
        hasFirstName,
        setupDone: false,
        hasMemorizations: Object.keys(ranges ?? {}).length > 0,
        hasPlan: plan != null,
      };
      const steps = onboardingSteps(facts);
      if (!steps.includes('memorizations')) {
        // Existing user with data: never offer setup on this device again.
        await markOnboardingDone(userId);
      }
      setState({status: 'ready', userId, steps});
    } catch (error) {
      setState({
        status: 'error',
        userId,
        message:
          typeof error === 'string' && error
            ? error
            : `${i18n.t('errors.loadUser')}. ${i18n.t('errors.tryAgain')}`,
      });
    }
  }, [dispatch, userId]);

  useEffect(() => {
    check();
  }, [check]);

  const finish = useCallback(() => {
    if (!userId) {
      return;
    }
    markOnboardingDone(userId);
    setState({status: 'ready', userId, steps: []});
  }, [userId]);

  if (!userId || state.userId !== userId || state.status === 'checking') {
    return {status: 'checking'};
  }
  if (state.status === 'error') {
    return {status: 'error', message: state.message, retry: check};
  }
  return {status: 'ready', steps: state.steps, finish};
}
