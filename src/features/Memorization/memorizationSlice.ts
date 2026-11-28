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
  isDeleting: boolean;
  error: string | null;
  deleteError: string | null;
} = {
  ranges: {},
  isLoading: false,
  isDeleting: false,
  error: null,
  deleteError: null,
};

export const memorizationSlice = createSlice({
  name: 'memorization',
  initialState,
  reducers: {
    clearDeleteError: state => {
      state.deleteError = null;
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
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addMemorizationRanges.fulfilled, (state, action) => {
        handleRangesFulfilled(state, action.payload);
      })
      .addCase(addMemorizationRanges.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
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

export const {clearDeleteError} = memorizationSlice.actions;

export const selectMemorizationRanges = (state: RootState) =>
  state.memorization.ranges;
export const selectMemorizationLoading = (state: RootState) =>
  state.memorization.isLoading;
export const selectMemorizationDeleting = (state: RootState) =>
  state.memorization.isDeleting;
export const selectMemorizationDeleteError = (state: RootState) =>
  state.memorization.deleteError;

export default memorizationSlice.reducer;
