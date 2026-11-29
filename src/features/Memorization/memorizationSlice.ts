import {createSlice} from '@reduxjs/toolkit';
import type {RootState} from '../../store';
import {
  fetchMemorizations,
  addMemorizationRanges,
  removeMemorizationRange,
  MemorizationRanges,
} from './memorizationAction';

const initialState: {
  ranges: MemorizationRanges;
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  /** Load (GET /memorizations) failure. */
  error: string | null;
  /** Add ranges (POST /memorizations/ranges) failure. */
  saveError: string | null;
  deleteError: string | null;
} = {
  ranges: {},
  isLoading: false,
  isSaving: false,
  isDeleting: false,
  error: null,
  saveError: null,
  deleteError: null,
};

export const memorizationSlice = createSlice({
  name: 'memorization',
  initialState,
  reducers: {
    clearDeleteError: state => {
      state.deleteError = null;
    },
    clearSaveError: state => {
      state.saveError = null;
    },
  },
  extraReducers: builder => {
    const handleRangesFulfilled = (
      state: typeof initialState,
      ranges: MemorizationRanges,
    ) => {
      state.isLoading = false;
      state.ranges = ranges;
      state.error = null;
    };

    builder
      .addCase(fetchMemorizations.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMemorizations.fulfilled, (state, action) => {
        handleRangesFulfilled(state, action.payload);
      })
      .addCase(fetchMemorizations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(addMemorizationRanges.pending, state => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(addMemorizationRanges.fulfilled, (state, action) => {
        state.isSaving = false;
        state.saveError = null;
        state.ranges = action.payload;
      })
      .addCase(addMemorizationRanges.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError = action.payload as string;
      })
      .addCase(removeMemorizationRange.pending, state => {
        state.isDeleting = true;
        state.deleteError = null;
      })
      .addCase(removeMemorizationRange.fulfilled, (state, action) => {
        state.isDeleting = false;
        state.deleteError = null;
        state.ranges = action.payload;
      })
      .addCase(removeMemorizationRange.rejected, (state, action) => {
        state.isDeleting = false;
        state.deleteError = action.payload as string;
      });
  },
});

export const {clearDeleteError, clearSaveError} = memorizationSlice.actions;

export const selectMemorizationRanges = (state: RootState) =>
  state.memorization.ranges;
export const selectMemorizationLoading = (state: RootState) =>
  state.memorization.isLoading;
export const selectMemorizationError = (state: RootState) =>
  state.memorization.error;
export const selectMemorizationSaving = (state: RootState) =>
  state.memorization.isSaving;
export const selectMemorizationSaveError = (state: RootState) =>
  state.memorization.saveError;
export const selectMemorizationDeleting = (state: RootState) =>
  state.memorization.isDeleting;
export const selectMemorizationDeleteError = (state: RootState) =>
  state.memorization.deleteError;

export default memorizationSlice.reducer;
