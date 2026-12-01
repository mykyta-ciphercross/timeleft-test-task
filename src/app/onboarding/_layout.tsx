import { Stack, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  onboardingStep,
  ONBOARDING_STEPS,
} from '@/features/onboarding/components/OnboardingLayout';
import { ProgressBar, useTheme } from '@/shared/ui';

/**
 * Onboarding stack (D8): welcome → location → city. The progress bar lives HERE, above the
 * stack, so it stays fixed while the screens slide underneath and only its fill animates to the
 * next step (user test feedback: it used to slide away with each screen).
 */
export default function OnboardingLayout() {
  const { colors, size, space } = useTheme();
  const insets = useSafeAreaInsets();
  const step = onboardingStep(usePathname());

  return (
    <View style={[styles.root, { backgroundColor: colors.bg.canvas }]}>
      <View
        style={{
          paddingTop: insets.top + space.l,
          paddingHorizontal: size.screenGutter,
        }}
      >
        <ProgressBar step={step} total={ONBOARDING_STEPS} />
      </View>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.canvas } }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
