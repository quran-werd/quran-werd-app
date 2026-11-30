import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import AuthScreen from '../screens/AuthScreen';
import MainTabs from './MainTabs';
import RevisionScreen from '../screens/RevisionScreen';
import ProfileScreen from '../screens/ProfileScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import OnboardingGateScreen from '../screens/OnboardingScreen/OnboardingGateScreen';
import MemorizationScreen from '../screens/MemorizationScreen';
import {useAppSelector} from '../store/hooks';
import {selectIsAuthenticated} from '../features/Auth/authSlice';
import {useOnboardingGate} from './useOnboardingGate';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Revision: {werdId?: string};
  Profile: undefined;
  OnboardingGate: undefined;
  Onboarding: undefined;
  OnboardingMushaf: {initialPage?: number};
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking = {
  prefixes: ['quranwerd://'],
  config: {
    screens: {
      Revision: 'revision',
      Main: {
        screens: {
          Home: 'home',
          MemorizationStack: 'memorization',
          Plan: 'plan',
        },
      },
    },
  },
};

export {linking};

export default function RootNavigator() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const gate = useOnboardingGate();

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthScreen} />
      ) : gate.status !== 'ready' ? (
        <Stack.Screen name="OnboardingGate">
          {() => (
            <OnboardingGateScreen
              error={gate.status === 'error' ? gate.message : null}
              onRetry={gate.status === 'error' ? gate.retry : undefined}
            />
          )}
        </Stack.Screen>
      ) : gate.steps.length > 0 ? (
        <>
          <Stack.Screen name="Onboarding">
            {() => <OnboardingScreen steps={gate.steps} onDone={gate.finish} />}
          </Stack.Screen>
          {/* The same mushaf selection screen as «محفوظاتي» → «إضافة». */}
          <Stack.Screen
            name="OnboardingMushaf"
            component={MemorizationScreen as React.ComponentType<any>}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="Revision" component={RevisionScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
