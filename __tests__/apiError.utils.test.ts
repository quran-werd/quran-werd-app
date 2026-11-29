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

  it('includes status and the server error message for HTTP failures', () => {
    const error = httpError(400, {
      success: false,
      error: 'Memorization validation failed',
    });
    expect(getApiErrorStatus(error)).toBe(400);
    expect(describeApiError(error, KEY)).toBe(
      'تعذّر حفظ النطاقات (400: Memorization validation failed)',
    );
  });

  it('falls back to body.message, then to the bare status', () => {
    expect(describeApiError(httpError(500, {message: 'Boom'}), KEY)).toBe(
      `${i18n.t(KEY)} (500: Boom)`,
    );
    expect(describeApiError(httpError(502, '<html>bad gateway</html>'), KEY)).toBe(
      `${i18n.t(KEY)} (502)`,
    );
    expect(describeApiError(httpError(503, {error: '   '}), KEY)).toBe(
      `${i18n.t(KEY)} (503)`,
    );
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
      `${i18n.t('errors.loadPlan')} (404: Plan not found)`,
    );
  });

  it('handles unknown errors with just the action message', () => {
    expect(describeApiError(new Error('boom'), KEY)).toBe(`${i18n.t(KEY)}.`);
    expect(getApiErrorInfo(undefined)).toEqual({kind: 'unknown'});
  });

  it('toErrorMessage keeps already-localized thunk payloads', () => {
    expect(toErrorMessage('رسالة جاهزة (400)', KEY)).toBe('رسالة جاهزة (400)');
    expect(toErrorMessage(httpError(401, {error: 'Unauthorized'}), KEY)).toBe(
      `${i18n.t(KEY)} (401: Unauthorized)`,
    );
  });

  it('localizes in English too', async () => {
    await i18n.changeLanguage('en');
    expect(describeApiError(httpError(400, {error: 'Bad'}), KEY)).toBe(
      "Couldn't save the ranges (400: Bad)",
    );
    await i18n.changeLanguage('ar');
  });
});
