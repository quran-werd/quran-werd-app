import axios from 'axios';
import i18n from '../i18n';
import {ApiError} from '../types/api.types';

/** Longest server message we show inline; longer ones are cut with "…". */
export const MAX_SERVER_MESSAGE_LENGTH = 80;

export type ApiErrorKind = 'timeout' | 'network' | 'http' | 'unknown';

export type ApiErrorInfo = {
  kind: ApiErrorKind;
  status?: number;
  serverMessage?: string;
};

const truncate = (text: string, max = MAX_SERVER_MESSAGE_LENGTH): string =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/**
 * Normalizes any thrown value from a werd API call (axios error, ApiError for a
 * `success: false` body, or anything else) into what the UI needs to explain it.
 */
export function getApiErrorInfo(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (!status) {
      const isTimeout =
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT' ||
        !!error.message?.toLowerCase().includes('timeout');
      return {kind: isTimeout ? 'timeout' : 'network'};
    }
    const data = error.response?.data as unknown;
    let serverMessage: string | undefined;
    if (data && typeof data === 'object') {
      const body = data as {error?: unknown; message?: unknown};
      const raw =
        typeof body.error === 'string'
          ? body.error
          : typeof body.message === 'string'
            ? body.message
            : undefined;
      serverMessage = raw?.trim() ? truncate(raw.trim()) : undefined;
    }
    return {kind: 'http', status, serverMessage};
  }
  if (error instanceof ApiError) {
    return {
      kind: 'http',
      status: error.status,
      serverMessage: error.message?.trim()
        ? truncate(error.message.trim())
        : undefined,
    };
  }
  return {kind: 'unknown'};
}

/**
 * Builds the localized, user-visible message for a failed request:
 *  - timeout  → "<action failed>. <server may be asleep, retry>"
 *  - network  → "<action failed>. <check your connection>"
 *  - HTTP     → "<action failed> (400: server message)"
 * `messageKey` is the i18n key of the action-specific sentence, e.g.
 * `errors.saveRanges`.
 */
export function describeApiError(error: unknown, messageKey: string): string {
  const base = i18n.t(messageKey);
  const info = getApiErrorInfo(error);

  if (__DEV__) {
    console.warn(
      `[api] ${messageKey} failed (${info.kind}${
        info.status ? ` ${info.status}` : ''
      })${info.serverMessage ? `: ${info.serverMessage}` : ''}`,
      info.kind === 'unknown' ? error : '',
    );
  }

  switch (info.kind) {
    case 'timeout':
      return `${base}. ${i18n.t('errors.timeoutHint')}`;
    case 'network':
      return `${base}. ${i18n.t('errors.networkHint')}`;
    case 'http':
      return info.serverMessage
        ? `${base} (${info.status}: ${info.serverMessage})`
        : `${base} (${info.status})`;
    default:
      return `${base}.`;
  }
}

/** Status code of a failed request, if the server answered. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return getApiErrorInfo(error).status;
}

/**
 * For UI code that catches a rejected `unwrap()`: thunks reject with an
 * already-localized string, anything else is described with `messageKey`.
 */
export function toErrorMessage(error: unknown, messageKey: string): string {
  if (typeof error === 'string' && error) {
    return error;
  }
  return describeApiError(error, messageKey);
}
