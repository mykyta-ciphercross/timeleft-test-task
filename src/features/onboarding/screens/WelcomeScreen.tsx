import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Text, TypeBubble, useThemedStyles, type Theme } from '@/shared/ui';

import { OnboardingLayout } from '../components/OnboardingLayout';

/** Onboarding step 1 (D8): the value proposition. */
export function WelcomeScreen() {
  const styles = useThemedStyles(createStyles);
  return (
    <OnboardingLayout
      step={1}
      title="Meet new people"
      accent="every week"
      subtitle="Dinners, drinks and runs with strangers who might become friends — in your city."
      footer={
        <Button
          label="Get started"
          onPress={() => router.push('/onboarding/location')}
          testID="welcome-start"
        />
      }
    >
      <View
        style={styles.bubbles}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <TypeBubble tone="dinner" size="large" />
        <TypeBubble tone="drink" size="large" />
        <TypeBubble tone="run" size="large" />
      </View>
      <Text variant="meta" color="secondary">
        Browse events near you, see how full they are, and book a seat in a tap.
      </Text>
    </OnboardingLayout>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    bubbles: { flexDirection: 'row', gap: space.m, paddingVertical: space.l },
  });
