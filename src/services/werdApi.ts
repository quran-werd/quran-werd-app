import axios, {AxiosInstance, AxiosError} from 'axios';
import {API_BASE_URL} from './config';
import {ApiError, ApiResponse} from '../types/api.types';
import i18n from '../i18n';

// Render free-tier cold starts can exceed 60s (measured ~77s TTFB on 2026-11-28).
export const WERD_API_TIMEOUT_MS = 90_000;

const werdApiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: WERD_API_TIMEOUT_MS,
  headers: {'Content-Type': 'application/json'},
});

let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

export const getAuthToken = (): string | null => {
  return authToken;
};

export const clearAuthToken = () => {
  authToken = null;
};

werdApiClient.interceptors.request.use(config => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

werdApiClient.interceptors.response.use(
  response => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    if (error.response?.status === 401) {
      clearAuthToken();
    }
    return Promise.reject(error);
  },
);

export function isTimeoutOrNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  const isTimeout =
    error.code === 'ECONNABORTED' ||
    error.message?.toLowerCase().includes('timeout');
  const isNetworkError = error.message === 'Network Error';
  return isTimeout || isNetworkError;
}

function getAxiosResponseErrorMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) {
    return null;
  }
  const data = error.response?.data;
  if (
    data &&
    typeof data === 'object' &&
    'error' in data &&
    typeof (data as {error: unknown}).error === 'string' &&
    (data as {error: string}).error
  ) {
    return (data as {error: string}).error;
  }
  return null;
}

export function getApiErrorMessage(error: unknown): string {
  if (isTimeoutOrNetworkError(error)) {
    if (__DEV__) {
      console.warn(
        `[werdApi] ${
          axios.isAxiosError(error) && error.code === 'ECONNABORTED'
            ? 'Timeout'
            : 'Network error'
        } connecting to ${API_BASE_URL}`,
      );
    }
    return i18n.t('auth.networkError');
  }

  const responseMessage = getAxiosResponseErrorMessage(error);
  if (responseMessage) {
    return responseMessage;
  }

  if (error instanceof ApiError) {
    return error.message;
  }

  return error instanceof Error ? error.message : 'Request failed';
}

export async function werdApiRequest<T>(
  url: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    data?: unknown;
  },
): Promise<T> {
  const {method = 'GET', data} = options || {};
  const response = await werdApiClient.request<ApiResponse<T>>({
    url,
    method,
    data,
  });

  const body = response.data;
  if (!body.success) {
    throw new ApiError(body.error, response.status);
  }

  return body.data;
}

export {werdApiClient};
