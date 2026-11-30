import {AxiosError} from 'axios';
import i18n from '../src/i18n';
import {ApiError} from '../src/types/api.types';
import {
  describeApiError,
  getApiErrorInfo,
  getApiErrorStatus,
  MAX_SERVER_MESSAGE_LENGTH,
  toErrorMessage,
} from '../src/utils/apiError.utils';

function httpError(status: number, data: unknown): AxiosError {
  const error = new AxiosError(`Request failed with status code ${status}`);
  error.response = {
    status,
    statusText: '',
    headers: {},
    config: {} as never,
    data,
  };
  return error;
}

function noResponseError(message: string, code?: string): AxiosError {
  const error = new AxiosError(message);
  if (code) {
    error.code = code;
  }
  return error;
}

const KEY = 'errors.saveRanges';

describe('apiError.utils', () => {
  beforeAll(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await i18n.changeLanguage('ar');
  });

  it('classifies timeouts', () => {
    expect(
      getApiErrorInfo(noResponseError('timeout of 90000ms exceeded', 'ECONNABORTED')),
    ).toEqual({kind: 'timeout'});
    expect(describeApiError(noResponseError('timeout exceeded'), KEY)).toBe(
      `${i18n.t(KEY)}. ${i18n.t('errors.timeoutHint')}`,
    );
  });

  it('classifies network errors', () => {
    const error = noResponseError('Network Error', 'ERR_NETWORK');
    expect(getApiErrorInfo(error)).toEqual({kind: 'network'});
    expect(describeApiError(error, KEY)).toBe(
      `${i18n.t(KEY)}. ${i18n.t('errors.networkHint')}`,
    );
  });

  it('shows only a plain sentence for HTTP failures (no status, no server text)', () => {
    const error = httpError(400, {
      success: false,
      error: 'Memorization validation failed',
    });
    expect(getApiErrorStatus(error)).toBe(400);
    const message = describeApiError(error, KEY);
    expect(message).toBe('تعذّر حفظ النطاقات. حاول مرة أخرى.');
    expect(message).not.toMatch(/\d/);
    expect(message).not.toContain('validation');
  });

  it('never leaks status codes or server text whatever the body is', () => {
    for (const [status, body] of [
      [500, {message: 'Boom'}],
      [502, '<html>bad gateway</html>'],
      [503, {error: '   '}],
      [401, {error: 'Unauthorized'}],
    ] as const) {
      expect(describeApiError(httpError(status, body), KEY)).toBe(
        `${i18n.t(KEY)}. ${i18n.t('errors.tryAgain')}`,
      );
    }
  });

  it('keeps status and server message in the info used for dev logs', () => {
    expect(
      getApiErrorInfo(httpError(400, {error: 'Memorization validation failed'})),
    ).toEqual({
      kind: 'http',
      status: 400,
      serverMessage: 'Memorization validation failed',
    });
  });

  it('truncates long server messages', () => {
    const long = 'x'.repeat(300);
    const info = getApiErrorInfo(httpError(400, {error: long}));
    expect(info.serverMessage).toHaveLength(MAX_SERVER_MESSAGE_LENGTH);
    expect(info.serverMessage?.endsWith('…')).toBe(true);
  });

  it('handles ApiError (success:false body on a 2xx)', () => {
    const error = new ApiError('Plan not found', 404);
    expect(describeApiError(error, 'errors.loadPlan')).toBe(
      `${i18n.t('errors.loadPlan')}. ${i18n.t('errors.tryAgain')}`,
    );
  });

  it('handles unknown errors with just the action message', () => {
    expect(describeApiError(new Error('boom'), KEY)).toBe(
      `${i18n.t(KEY)}. ${i18n.t('errors.tryAgain')}`,
    );
    expect(getApiErrorInfo(undefined)).toEqual({kind: 'unknown'});
  });

  it('toErrorMessage keeps already-localized thunk payloads', () => {
    expect(toErrorMessage('رسالة جاهزة', KEY)).toBe('رسالة جاهزة');
    expect(toErrorMessage(httpError(401, {error: 'Unauthorized'}), KEY)).toBe(
      `${i18n.t(KEY)}. ${i18n.t('errors.tryAgain')}`,
    );
  });

  it('localizes in English too', async () => {
    await i18n.changeLanguage('en');
    expect(describeApiError(httpError(400, {error: 'Bad'}), KEY)).toBe(
      "Couldn't save the ranges. Please try again.",
    );
    await i18n.changeLanguage('ar');
  });
});
