import {createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';
import {
  getRevisionPlan,
  generateRevisionPlan,
  updatePlanCapacity,
} from '../../services/revisionPlan.service';
import {ApiError} from '../../types/api.types';
import {describeApiError} from '../../utils/apiError.utils';

function isNotFound(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.status === 404;
  }
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export const fetchRevisionPlan = createAsyncThunk(
  'revisionPlan/fetch',
  async (_, {rejectWithValue}) => {
    try {
      return await getRevisionPlan();
    } catch (error) {
      // A 404 here means the user genuinely has no plan yet, not a failed
      // request — resolve to null so the UI shows the real empty state
      // instead of a load-error/retry state.
      if (isNotFound(error)) {
        return null;
      }
      return rejectWithValue(describeApiError(error, 'errors.loadPlan'));
    }
  },
);

export type PlanSettings = {dailyCapacity: number; revisionDays?: number[]};

export const generatePlan = createAsyncThunk(
  'revisionPlan/generate',
  async ({dailyCapacity, revisionDays}: PlanSettings, {rejectWithValue}) => {
    try {
      return await generateRevisionPlan(dailyCapacity, revisionDays);
    } catch (error) {
      return rejectWithValue(describeApiError(error, 'errors.generatePlan'));
    }
  },
);

export const updateCapacity = createAsyncThunk(
  'revisionPlan/updateCapacity',
  async ({dailyCapacity, revisionDays}: PlanSettings, {rejectWithValue}) => {
    try {
      return await updatePlanCapacity(dailyCapacity, revisionDays);
    } catch (error) {
      return rejectWithValue(describeApiError(error, 'errors.updatePlan'));
    }
  },
);

export type {
  RevisionPlan,
  CompletedWerd,
} from '../../services/revisionPlan.service';
