import {createSlice} from '@reduxjs/toolkit';
import type {RootState} from '../../store';
import {RevisionPlan} from '../../services/revisionPlan.service';
import {
  fetchRevisionPlan,
  generatePlan,
  updateCapacity,
} from './revisionPlanAction';

const initialState: {
  plan: RevisionPlan | null;
  /** GET /revision-plan in flight. */
  isLoading: boolean;
  /** Load failure. */
  error: string | null;
  /** generate / capacity update in flight. */
  isSaving: boolean;
  /** generate / capacity update failure (kept apart from load errors). */
  saveError: string | null;
} = {
  plan: null,
  isLoading: false,
  error: null,
  isSaving: false,
  saveError: null,
};

export const revisionPlanSlice = createSlice({
  name: 'revisionPlan',
  initialState,
  reducers: {
    clearPlanSaveError: state => {
      state.saveError = null;
    },
  },
  extraReducers: builder => {
    const setPlan = (
      state: typeof initialState,
      plan: RevisionPlan | null,
    ) => {
      state.isLoading = false;
      state.plan = plan;
      state.error = null;
    };

    builder
      .addCase(fetchRevisionPlan.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchRevisionPlan.fulfilled, (state, action) => {
        setPlan(state, action.payload);
      })
      .addCase(fetchRevisionPlan.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(generatePlan.pending, state => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(generatePlan.fulfilled, (state, action) => {
        state.isSaving = false;
        state.saveError = null;
        state.plan = action.payload;
        state.error = null;
      })
      .addCase(generatePlan.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError = action.payload as string;
      })
      .addCase(updateCapacity.pending, state => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(updateCapacity.fulfilled, (state, action) => {
        state.isSaving = false;
        state.saveError = null;
        state.plan = action.payload;
        state.error = null;
      })
      .addCase(updateCapacity.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError = action.payload as string;
      });
  },
});

export const selectRevisionPlan = (state: RootState) => state.revisionPlan.plan;
export const selectRevisionPlanLoading = (state: RootState) =>
  state.revisionPlan.isLoading;
export const selectRevisionPlanError = (state: RootState) =>
  state.revisionPlan.error;
export const selectRevisionPlanSaving = (state: RootState) =>
  state.revisionPlan.isSaving;
export const selectRevisionPlanSaveError = (state: RootState) =>
  state.revisionPlan.saveError;

export const {clearPlanSaveError} = revisionPlanSlice.actions;

export default revisionPlanSlice.reducer;
