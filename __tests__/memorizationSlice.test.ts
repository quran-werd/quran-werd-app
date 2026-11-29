import {AxiosError} from 'axios';
import reducer, {clearDeleteError} from '../src/features/Memorization/memorizationSlice';
import {
  fetchMemorizations,
  getDeleteRangeErrorMessage,
  removeMemorizationRange,
} from '../src/features/Memorization/memorizationAction';
import i18n from '../src/i18n';

type State = ReturnType<typeof reducer>;

const initial = (): State => reducer(undefined, {type: '@@INIT'});

const sampleRanges = {
  '1': [{from: 1, to: 7}],
};

const withRanges = (): State =>
  reducer(initial(), {
    type: fetchMemorizations.fulfilled.type,
    payload: sampleRanges,
  });

function axiosError(message: string, code?: string): AxiosError {
  const error = new AxiosError(message);
  if (code) {
    error.code = code;
  }
  return error;
}

describe('memorizationSlice delete range', () => {
  it('sets isDeleting without removing ranges while delete is in flight', () => {
    const state = reducer(withRanges(), {
      type: removeMemorizationRange.pending.type,
    });
    expect(state.isDeleting).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(state.deleteError).toBeNull();
    expect(state.ranges).toEqual(sampleRanges);
  });

  it('replaces ranges only after delete succeeds', () => {
    const pending = reducer(withRanges(), {
      type: removeMemorizationRange.pending.type,
    });
    const state = reducer(pending, {
      type: removeMemorizationRange.fulfilled.type,
      payload: {},
    });
    expect(state.isDeleting).toBe(false);
    expect(state.deleteError).toBeNull();
    expect(state.ranges).toEqual({});
  });

  it('keeps ranges and stores a delete error when delete fails', () => {
    const pending = reducer(withRanges(), {
      type: removeMemorizationRange.pending.type,
    });
    const state = reducer(pending, {
      type: removeMemorizationRange.rejected.type,
      payload: 'تعذّر حذف النطاق. حاول مرة أخرى.',
    });
    expect(state.isDeleting).toBe(false);
    expect(state.deleteError).toBe('تعذّر حذف النطاق. حاول مرة أخرى.');
    expect(state.ranges).toEqual(sampleRanges);
  });

  it('clears deleteError', () => {
    const rejected = reducer(withRanges(), {
      type: removeMemorizationRange.rejected.type,
      payload: 'error',
    });
    const state = reducer(rejected, clearDeleteError());
    expect(state.deleteError).toBeNull();
    expect(state.ranges).toEqual(sampleRanges);
  });
});

describe('getDeleteRangeErrorMessage', () => {
  it('explains a timeout (sleeping server)', () => {
    const error = axiosError('timeout of 90000ms exceeded', 'ECONNABORTED');
    expect(getDeleteRangeErrorMessage(error)).toBe(
      `${i18n.t('errors.deleteRange')}. ${i18n.t('errors.timeoutHint')}`,
    );
  });

  it('explains a network error', () => {
    const error = axiosError('Network Error');
    expect(getDeleteRangeErrorMessage(error)).toBe(
      `${i18n.t('errors.deleteRange')}. ${i18n.t('errors.networkHint')}`,
    );
  });

  it('appends the HTTP status and server message when the server rejects the delete', () => {
    const error = new AxiosError('Request failed with status code 400');
    error.response = {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: {} as never,
      data: {success: false, error: 'Memorization validation failed'},
    };
    expect(getDeleteRangeErrorMessage(error)).toBe(
      `${i18n.t('errors.deleteRange')} (400: Memorization validation failed)`,
    );
  });

  it('returns the localized generic delete error otherwise', () => {
    expect(getDeleteRangeErrorMessage(new Error('boom'))).toBe(
      `${i18n.t('errors.deleteRange')}.`,
    );
  });
});
