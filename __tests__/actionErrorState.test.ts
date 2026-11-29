import planReducer from '../src/features/RevisionPlan/revisionPlanSlice';
import sessionReducer, {
  clearCompleteError,
} from '../src/features/RevisionSession/revisionSessionSlice';
import {
  fetchRevisionPlan,
  generatePlan,
  updateCapacity,
} from '../src/features/RevisionPlan/revisionPlanAction';
import {
  completeWerd,
  fetchCurrentWerd,
} from '../src/features/RevisionSession/revisionSessionAction';

const plan = {
  _id: 'p1',
  userId: 'u1',
  dailyCapacity: 2,
  revisionDays: [0, 2, 4],
  incompleteAwrad: [],
  completedAwrad: [],
};

describe('revisionPlan save vs load state', () => {
  it.each([
    ['generate', generatePlan],
    ['capacity update', updateCapacity],
  ])(
    'a failed %s sets saveError, not the load error, and keeps the plan',
    (_label, thunk) => {
      let state = planReducer(undefined, {
        type: fetchRevisionPlan.fulfilled.type,
        payload: plan,
      });
      state = planReducer(state, {type: thunk.pending.type});
      expect(state.isSaving).toBe(true);
      expect(state.isLoading).toBe(false);
      state = planReducer(state, {
        type: thunk.rejected.type,
        payload: 'تعذّر تحديث الخطة (400)',
      });
      expect(state.isSaving).toBe(false);
      expect(state.saveError).toBe('تعذّر تحديث الخطة (400)');
      expect(state.error).toBeNull();
      expect(state.plan).toEqual(plan);
    },
  );

  it('a successful save clears saveError and stores the plan', () => {
    let state = planReducer(undefined, {
      type: updateCapacity.rejected.type,
      payload: 'x',
    });
    state = planReducer(state, {
      type: updateCapacity.fulfilled.type,
      payload: plan,
    });
    expect(state.saveError).toBeNull();
    expect(state.plan).toEqual(plan);
  });
});

describe('revisionSession complete vs load state', () => {
  it('a failed complete sets completeError without touching the load state', () => {
    let state = sessionReducer(undefined, {type: completeWerd.pending.type});
    expect(state.isCompleting).toBe(true);
    expect(state.isLoading).toBe(false);
    state = sessionReducer(state, {
      type: completeWerd.rejected.type,
      payload: 'تعذّر تسجيل إنهاء الورد (500)',
    });
    expect(state.isCompleting).toBe(false);
    expect(state.completeError).toBe('تعذّر تسجيل إنهاء الورد (500)');
    expect(state.error).toBeNull();
    state = sessionReducer(state, clearCompleteError());
    expect(state.completeError).toBeNull();
  });

  it('a failed load sets error', () => {
    const state = sessionReducer(undefined, {
      type: fetchCurrentWerd.rejected.type,
      payload: 'تعذّر تحميل ورد اليوم (503)',
    });
    expect(state.error).toBe('تعذّر تحميل ورد اليوم (503)');
    expect(state.isLoading).toBe(false);
  });
});
