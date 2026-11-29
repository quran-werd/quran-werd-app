import {createAsyncThunk} from '@reduxjs/toolkit';
import {
  getMemorizations,
  addRanges,
  deleteRange,
  MemorizationData,
} from '../../services/memorizations.service';
import {describeApiError} from '../../utils/apiError.utils';

// Keeps the localized message but appends the HTTP status (and the server's
// short message) so a server-side rejection (e.g. a 400 validation error) is
// distinguishable from a device/network problem in a screenshot.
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
