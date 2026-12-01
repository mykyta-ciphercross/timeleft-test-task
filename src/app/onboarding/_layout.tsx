import { Stack } from 'expo-router';

import { useTheme } from '@/shared/ui';

/** Onboarding stack (D8): welcome → location → city. Back works between steps. */
export default function OnboardingLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.canvas } }}
    />
  );
}
