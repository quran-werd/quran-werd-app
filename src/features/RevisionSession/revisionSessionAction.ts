import {createAsyncThunk} from '@reduxjs/toolkit';
import {
  getCurrentWerd,
  completeWerd as completeWerdRequest,
  CurrentWerdResponse,
  CompleteWerdResponse,
} from '../../services/revisionPlan.service';
import {describeApiError} from '../../utils/apiError.utils';

export const fetchCurrentWerd = createAsyncThunk<CurrentWerdResponse>(
  'revisionSession/fetchCurrent',
  async (_, {rejectWithValue}) => {
    try {
      return await getCurrentWerd();
    } catch (error) {
      return rejectWithValue(describeApiError(error, 'errors.loadWerd'));
    }
  },
);

export const completeWerd = createAsyncThunk<CompleteWerdResponse, string>(
  'revisionSession/complete',
  async (werdId, {rejectWithValue}) => {
    try {
      return await completeWerdRequest(werdId);
    } catch (error) {
      return rejectWithValue(describeApiError(error, 'errors.completeWerd'));
    }
  },
);
