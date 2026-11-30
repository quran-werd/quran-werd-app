import AsyncStorage from '@react-native-async-storage/async-storage';

// Per-user, per-device flag: the first-login setup (memorizations + plan) was
// finished, skipped, or not needed. The name step does not depend on it.
const keyFor = (userId: string) => `@quran_werd_onboarded:${userId}`;

export const isOnboardingDone = async (userId: string): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(keyFor(userId))) === '1';
  } catch {
    return false;
  }
};

export const markOnboardingDone = async (userId: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(keyFor(userId), '1');
  } catch {
    // Not fatal: at worst the app checks the user's data again next launch.
  }
};
