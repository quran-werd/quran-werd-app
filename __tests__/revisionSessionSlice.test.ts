import reducer from '../src/features/RevisionSession/revisionSessionSlice';
import {fetchCurrentWerd} from '../src/features/RevisionSession/revisionSessionAction';
import {
  generatePlan,
  updateCapacity,
} from '../src/features/RevisionPlan/revisionPlanAction';

const plan = (revisionDays?: number[]) => ({
  _id: 'p',
  userId: 'u',
  dailyCapacity: 2,
  revisionDays,
  incompleteAwrad: [],
  completedAwrad: [],
});

describe('revisionSession revisionDays', () => {
  const initial = reducer(undefined, {type: 'init'});

  it('defaults to every day', () => {
    expect(initial.revisionDays).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('takes the days from /revision-plan/current', () => {
    const state = reducer(
      initial,
      fetchCurrentWerd.fulfilled(
        {
          revisionDays: [6, 0, 1],
          current: null,
          next: null,
          planStatus: 'active',
        },
        'req',
      ),
    );
    expect(state.revisionDays).toEqual([0, 1, 6]);
  });

  it('falls back to every day when an old server omits revisionDays', () => {
    const state = reducer(
      reducer(
        initial,
        generatePlan.fulfilled(plan([1]), 'req', {dailyCapacity: 2}),
      ),
      fetchCurrentWerd.fulfilled(
        {current: null, next: null, planStatus: 'active'},
        'req',
      ),
    );
    expect(state.revisionDays).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('follows a plan saved from the Plan tab, without touching pages', () => {
    const state = reducer(
      initial,
      updateCapacity.fulfilled(plan([2, 4]), 'req', {dailyCapacity: 2}),
    );
    expect(state.revisionDays).toEqual([2, 4]);
  });
});
