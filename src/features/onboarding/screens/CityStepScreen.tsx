import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useEvents } from '@/features/events/api/queries';
import { buildFilterOptions } from '@/features/events/selectors/filters';
import { useDiscoverStore } from '@/features/events/store/discoverStore';
import { KNOWN_CITIES } from '@/features/location/cities';
import { Button, OptionRow, useThemedStyles, type Theme } from '@/shared/ui';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { usePrefsStore } from '../prefsStore';

/** Default city when location isn't available (D8). */
export const DEFAULT_CITY_ID = 1; // Paris

const SUBTITLES: Record<string, string> = {
  denied: 'No problem — pick a city instead. You can turn location on later in Settings.',
  far: "We don't have events near you yet. Pick a city to browse.",
  unavailable: "We couldn't get your location right now. Pick a city instead.",
};

/**
 * Onboarding step 3 (D8): city picker with Paris preselected. Cities come from the data when it
 * has loaded (busiest first), else from the static table — onboarding never waits on the API.
 */
export function CityStepScreen() {
  const styles = useThemedStyles(createStyles);
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const { data } = useEvents();
  const setCity = useDiscoverStore((s) => s.setCity);
  const finishOnboarding = usePrefsStore((s) => s.finishOnboarding);
  const useLocation = usePrefsStore((s) => s.useLocation);
  // Replaying the welcome keeps a city chosen earlier; a first launch starts on Paris.
  const [selected, setSelected] = useState<number | null>(
    () => useDiscoverStore.getState().filters.cityId ?? DEFAULT_CITY_ID,
  );

  const cities = useMemo(() => {
    const fromData = data ? buildFilterOptions(data).cities : [];
    if (fromData.length > 0)
      return fromData.map((c) => ({ id: c.id, name: c.name, detail: `${c.count} events` }));
    return Object.entries(KNOWN_CITIES).map(([id, c]) => ({
      id: Number(id),
      name: c.name,
      detail: undefined,
    }));
  }, [data]);

  const finish = () => {
    const current = useDiscoverStore.getState();
    if (selected !== current.filters.cityId || current.citySource === null) {
      setCity(selected, selected === DEFAULT_CITY_ID ? 'default' : 'manual');
    }
    finishOnboarding(reason === 'far' ? useLocation : false);
    router.replace('/');
  };

  return (
    <OnboardingLayout
      step={3}
      title="Pick your"
      accent="city"
      subtitle={(reason && SUBTITLES[reason]) || 'Where would you like to meet people?'}
      footer={<Button label="Continue" onPress={finish} testID="city-continue" />}
    >
      <View accessibilityRole="radiogroup" style={styles.list}>
        {cities.map((city) => (
          <OptionRow
            key={city.id}
            label={city.name}
            detail={city.detail}
            selected={selected === city.id}
            onPress={() => setSelected(city.id)}
            testID={`onboarding-city-${city.id}`}
          />
        ))}
        <OptionRow
          label="All cities"
          detail="Browse everywhere"
          selected={selected === null}
          onPress={() => setSelected(null)}
          testID="onboarding-city-all"
        />
      </View>
    </OnboardingLayout>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    list: { gap: space.s },
  });
