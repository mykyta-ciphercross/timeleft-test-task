import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDiscoverStore } from '@/features/events/store/discoverStore';
import { detectCity, requestLocationPermission } from '@/features/location/location';
import { OptionCard, Text, useThemedStyles, type Theme } from '@/shared/ui';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { usePrefsStore } from '../prefsStore';

/**
 * Onboarding step 2 (D8): explain WHY before the system prompt. "Use my location" opens the
 * OS prompt; "Choose a city" is the alternative App Store guideline 5.1.1 asks for
 * ("provide alternative solutions for users who don't grant consent").
 */
export function LocationStepScreen() {
  const styles = useThemedStyles(createStyles);
  const setCity = useDiscoverStore((s) => s.setCity);
  const finishOnboarding = usePrefsStore((s) => s.finishOnboarding);
  const [busy, setBusy] = useState(false);

  const useMyLocation = async () => {
    setBusy(true);
    try {
      const permission = await requestLocationPermission();
      if (permission !== 'granted') {
        router.push({ pathname: '/onboarding/city', params: { reason: 'denied' } });
        return;
      }
      const result = await detectCity();
      if (result.kind === 'city') {
        setCity(result.cityId, 'gps');
        finishOnboarding(true);
        router.replace('/');
      } else if (result.kind === 'no-city') {
        // Located, but no supported city nearby (e.g. the simulator's Cupertino default).
        usePrefsStore.getState().setUseLocation(true);
        router.push({ pathname: '/onboarding/city', params: { reason: 'far' } });
      } else {
        // Permission granted but no fix (services off, timeout): don't claim "no events near you".
        router.push({ pathname: '/onboarding/city', params: { reason: 'unavailable' } });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <OnboardingLayout
      step={2}
      title="Find events"
      accent="near you"
      subtitle="We use your location once to pick the nearest city with Timeleft events. It stays on your device and you can change the city any time."
    >
      <View style={styles.options}>
        <OptionCard
          emoji="📍"
          label={busy ? 'Finding your city…' : 'Use my location'}
          onPress={useMyLocation}
          accessibilityHint="Asks for location permission, then picks the nearest city"
          testID="use-location"
        />
        <OptionCard
          emoji="🏙️"
          label="Choose a city"
          onPress={() => router.push('/onboarding/city')}
          testID="choose-city"
        />
      </View>
      <Text variant="meta" color="secondary">
        You can turn location on or off later in Settings.
      </Text>
    </OnboardingLayout>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    options: { gap: space.m, paddingTop: space.l },
  });
