import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { OptionRow, SheetLayout, useThemedStyles, type Theme } from '@/shared/ui';

import { useEventViews } from '../hooks/useEventViews';
import { buildFilterOptions } from '../selectors/filters';
import { useDiscoverStore } from '../store/discoverStore';

/**
 * City picker opened from the Discover headline (D8). Cities come from the data, busiest first.
 * Milestone 8 adds location-based defaults and saves the choice.
 */
export function CityPickerSheet() {
  const styles = useThemedStyles(createStyles);
  const { query } = useEventViews();
  const cityId = useDiscoverStore((s) => s.filters.cityId);
  const setCity = useDiscoverStore((s) => s.setCity);
  const cities = useMemo(() => buildFilterOptions(query.data ?? []).cities, [query.data]);

  const choose = (id: number | null) => {
    setCity(id);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SheetLayout title="Choose a city" scroll>
      <View accessibilityRole="radiogroup" style={styles.list}>
        <OptionRow
          label="All cities"
          detail="Browse events everywhere"
          selected={cityId === null}
          onPress={() => choose(null)}
          testID="city-all"
        />
        {cities.map((city) => (
          <OptionRow
            key={city.id}
            label={city.name}
            detail={`${city.country ? `${city.country} · ` : ''}${city.count} events`}
            selected={cityId === city.id}
            onPress={() => choose(city.id)}
            testID={`city-${city.id}`}
          />
        ))}
      </View>
    </SheetLayout>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    list: { gap: space.s, paddingBottom: space.l },
  });
