import {createAsyncThunk} from '@reduxjs/toolkit';
import {
  getMemorizations,
  addRanges,
  deleteRange,
  MemorizationData,
} from '../../services/memorizations.service';
import {describeApiError} from '../../utils/apiError.utils';

// Plain-language message for the delete modal; the status and server text
// only go to the dev log.
export const getDeleteRangeErrorMessage = (error: unknown): string =>
  describeApiError(error, 'errors.deleteRange');

export const getSaveRangesErrorMessage = (error: unknown): string =>
  describeApiError(error, 'errors.saveRanges');

export const fetchMemorizations = createAsyncThunk(
  'memorization/fetchMemorizations',
  async (_, {rejectWithValue}) => {
    try {
      const data = await getMemorizations();
      return data.ranges;
    } catch (error) {
      return rejectWithValue(describeApiError(error, 'errors.loadMemorizations'));
    }
  },
);

export const addMemorizationRanges = createAsyncThunk(
  'memorization/addRanges',
  async (
    ranges: {surah: number; from: number; to: number}[],
    {rejectWithValue},
  ) => {
    try {
      const data = await addRanges(ranges);
      return data.ranges;
    } catch (error) {
      return rejectWithValue(getSaveRangesErrorMessage(error));
    }
  },
);

export const removeMemorizationRange = createAsyncThunk(
  'memorization/deleteRange',
  async (
    {surah, from, to}: {surah: number; from: number; to: number},
    {rejectWithValue},
  ) => {
    try {
      const data = await deleteRange(surah, from, to);
      return data.ranges;
    } catch (error) {
      return rejectWithValue(getDeleteRangeErrorMessage(error));
    }
  },
);

export type MemorizationRanges = MemorizationData['ranges'];
