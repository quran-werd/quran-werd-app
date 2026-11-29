import {AxiosError} from 'axios';
import {configureStore} from '@reduxjs/toolkit';

jest.mock('../src/services/memorizations.service', () => ({
  getMemorizations: jest.fn(),
  addRanges: jest.fn(),
  deleteRange: jest.fn(),
}));

import * as service from '../src/services/memorizations.service';
import memorizationReducer from '../src/features/Memorization/memorizationSlice';
import {
  addMemorizationRanges,
  fetchMemorizations,
  removeMemorizationRange,
} from '../src/features/Memorization/memorizationAction';
import i18n from '../src/i18n';

const mocked = service as jest.Mocked<typeof service>;

const existing = {'2': [{from: 1, to: 5}]};

function makeStore() {
  const store = configureStore({reducer: {memorization: memorizationReducer}});
  return store;
}

function rejection400(): AxiosError {
  const error = new AxiosError('Request failed with status code 400');
  error.response = {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as never,
    data: {
      success: false,
      error: 'Memorization validation failed: ranges.2.0.rangeId: Path `rangeId` is required.',
    },
  };
  return error;
}

async function seeded() {
  const store = makeStore();
  mocked.getMemorizations.mockResolvedValueOnce({ranges: existing});
  await store.dispatch(fetchMemorizations());
  return store;
}

beforeAll(async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await i18n.changeLanguage('ar');
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('addMemorizationRanges (save ranges sheet)', () => {
  it('marks saving while pending and replaces ranges only on success', async () => {
    const store = await seeded();
    let resolve!: (v: {ranges: Record<string, {from: number; to: number}[]>}) => void;
    mocked.addRanges.mockReturnValueOnce(new Promise(r => (resolve = r)));

    const promise = store.dispatch(
      addMemorizationRanges([{surah: 2, from: 73, to: 75}]),
    );
    expect(store.getState().memorization.isSaving).toBe(true);
    expect(store.getState().memorization.ranges).toEqual(existing);

    const saved = {'2': [{from: 1, to: 5}, {from: 73, to: 75}]};
    resolve({ranges: saved});
    await promise;
    expect(store.getState().memorization.isSaving).toBe(false);
    expect(store.getState().memorization.ranges).toEqual(saved);
    expect(store.getState().memorization.saveError).toBeNull();
  });

  it('rejects with a visible message including the status and keeps ranges', async () => {
    const store = await seeded();
    mocked.addRanges.mockRejectedValueOnce(rejection400());

    const result = await store.dispatch(
      addMemorizationRanges([{surah: 2, from: 73, to: 75}]),
    );

    expect(addMemorizationRanges.rejected.match(result)).toBe(true);
    const message = result.payload as string;
    expect(message.startsWith(i18n.t('errors.saveRanges'))).toBe(true);
    expect(message).toContain('(400: Memorization validation failed');

    const state = store.getState().memorization;
    expect(state.isSaving).toBe(false);
    expect(state.saveError).toBe(message);
    expect(state.ranges).toEqual(existing);
    // A failed save is not a failed load.
    expect(state.error).toBeNull();
  });

  it('unwrap() rejects with the same message so the sheet can show it', async () => {
    const store = await seeded();
    mocked.addRanges.mockRejectedValueOnce(rejection400());
    await expect(
      store
        .dispatch(addMemorizationRanges([{surah: 2, from: 73, to: 75}]))
        .unwrap(),
    ).rejects.toEqual(expect.stringContaining('(400'));
  });

  it('explains a timeout from a sleeping server', async () => {
    const store = await seeded();
    const timeout = new AxiosError('timeout of 90000ms exceeded');
    timeout.code = 'ECONNABORTED';
    mocked.addRanges.mockRejectedValueOnce(timeout);
    const result = await store.dispatch(
      addMemorizationRanges([{surah: 2, from: 73, to: 75}]),
    );
    expect(result.payload).toBe(
      `${i18n.t('errors.saveRanges')}. ${i18n.t('errors.timeoutHint')}`,
    );
  });
});

describe('removeMemorizationRange', () => {
  it('keeps the range and exposes the status on failure', async () => {
    const store = await seeded();
    mocked.deleteRange.mockRejectedValueOnce(rejection400());

    const result = await store.dispatch(
      removeMemorizationRange({surah: 2, from: 1, to: 5}),
    );
    expect(removeMemorizationRange.rejected.match(result)).toBe(true);
    const state = store.getState().memorization;
    expect(state.isDeleting).toBe(false);
    expect(state.deleteError).toContain(i18n.t('errors.deleteRange'));
    expect(state.deleteError).toContain('(400');
    expect(state.ranges).toEqual(existing);
    expect(mocked.deleteRange).toHaveBeenCalledWith(2, 1, 5);
  });

  it('removes the range after the server confirms', async () => {
    const store = await seeded();
    mocked.deleteRange.mockResolvedValueOnce({ranges: {}});
    await store.dispatch(removeMemorizationRange({surah: 2, from: 1, to: 5}));
    expect(store.getState().memorization.ranges).toEqual({});
    expect(store.getState().memorization.deleteError).toBeNull();
  });
});

describe('fetchMemorizations', () => {
  it('stores a load error with status so the screen can offer retry', async () => {
    const store = makeStore();
    const error = new AxiosError('Request failed with status code 500');
    error.response = {
      status: 500,
      statusText: '',
      headers: {},
      config: {} as never,
      data: {success: false, error: 'Internal'},
    };
    mocked.getMemorizations.mockRejectedValueOnce(error);
    await store.dispatch(fetchMemorizations());
    const state = store.getState().memorization;
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe(`${i18n.t('errors.loadMemorizations')} (500: Internal)`);
  });
});
