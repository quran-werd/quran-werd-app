jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
  isErrorWithCode: () => false,
  isCancelledResponse: () => false,
}));

jest.mock('../src/utils/storage/auth.storage', () => ({
  saveAuthData: jest.fn(),
  clearAuthData: jest.fn(),
  saveStoredUser: jest.fn(),
}));

jest.mock('../src/services/werdApi', () => ({
  setAuthToken: jest.fn(),
  clearAuthToken: jest.fn(),
  getApiErrorMessage: jest.fn((error: unknown) =>
    error instanceof Error ? error.message : 'error',
  ),
  werdApiRequest: jest.fn(),
}));

import reducer from '../src/features/Auth/authSlice';
import {
  signInWithGoogle,
  signInWithMock,
} from '../src/features/Auth/authAction';

type State = ReturnType<typeof reducer>;

const initial = (): State => reducer(undefined, {type: '@@INIT'});

const user = {
  _id: 'u1',
  name: 'Osama',
  email: 'osama@example.com',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const authPayload = {token: 'jwt-token', user};

describe('authSlice sign-in loading', () => {
  it.each([
    ['Google', signInWithGoogle],
    ['mock', signInWithMock],
  ])('sets loading when %s sign-in starts', (_label, thunk) => {
    const state = reducer(initial(), {type: thunk.pending.type});
    expect(state.loading).toBe(true);
    expect(state.error).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it.each([
    ['Google', signInWithGoogle],
    ['mock', signInWithMock],
  ])('clears loading when %s sign-in succeeds', (_label, thunk) => {
    const pending = reducer(initial(), {type: thunk.pending.type});
    const state = reducer(pending, {
      type: thunk.fulfilled.type,
      payload: authPayload,
    });
    expect(state.loading).toBe(false);
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe('jwt-token');
    expect(state.user).toEqual(user);
    expect(state.error).toBeNull();
  });

  it.each([
    ['Google', signInWithGoogle],
    ['mock', signInWithMock],
  ])(
    'clears loading and stores the error when %s sign-in fails',
    (_label, thunk) => {
      const pending = reducer(initial(), {type: thunk.pending.type});
      const state = reducer(pending, {
        type: thunk.rejected.type,
        payload: 'Google sign-in failed',
      });
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(false);
      expect(state.error).toBe('Google sign-in failed');
    },
  );

  it('clears loading and leaves no error when the Google picker is cancelled', () => {
    const pending = reducer(initial(), {type: signInWithGoogle.pending.type});
    const state = reducer(pending, {
      type: signInWithGoogle.rejected.type,
      payload: null,
    });
    expect(state.loading).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.error).toBeNull();
  });
});
