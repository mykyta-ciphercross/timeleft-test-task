import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { useEvents } from '@/features/events/api/queries';
import { buildFilterOptions } from '@/features/events/selectors/filters';
import { useDiscoverStore, type CitySource } from '@/features/events/store/discoverStore';
import { KNOWN_CITIES } from '@/features/location/cities';
import {
  cityWhenStarted,
  detectCity,
  locationPermission,
  requestLocationPermission,
  type PermissionState,
} from '@/features/location/location';
import { usePrefsStore } from '@/features/onboarding/prefsStore';
import {
  Card,
  Icon,
  PressableScale,
  Screen,
  Text,
  useTheme,
  useThemedStyles,
  type Theme,
} from '@/shared/ui';

const SOURCE_LABEL: Record<CitySource, string> = {
  gps: 'from your location',
  manual: 'chosen by you',
  default: 'default',
};

/**
 * Settings (§5.6): location switch (D8), city, replay welcome (D17), version.
 * The app can't revoke the OS permission; turning the switch off just stops using it.
 */
export function SettingsScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const useLocation = usePrefsStore((s) => s.useLocation);
  const setUseLocation = usePrefsStore((s) => s.setUseLocation);
  const replayWelcome = usePrefsStore((s) => s.replayWelcome);
  const cityId = useDiscoverStore((s) => s.filters.cityId);
  const citySource = useDiscoverStore((s) => s.citySource);
  const setCity = useDiscoverStore((s) => s.setCity);
  const { data } = useEvents();
  const [permission, setPermission] = useState<PermissionState | null>(null);

  const refreshPermission = useCallback(() => {
    locationPermission()
      .then(setPermission)
      .catch(() => setPermission('denied'));
  }, []);

  // Re-check when coming back from the system Settings app.
  useEffect(() => {
    refreshPermission();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshPermission());
    return () => sub.remove();
  }, [refreshPermission]);

  // Until the async permission check returns, trust the saved preference (no off→on flicker).
  const locationOn = permission === null ? useLocation : useLocation && permission === 'granted';
  // The city follows the device only once GPS actually picked one. With location on but no
  // Timeleft city nearby, the manual picker is still how you choose.
  const cityFollowsDevice = locationOn && citySource === 'gps';

  const applyLocation = async () => {
    const read = () => {
      const s = useDiscoverStore.getState();
      return { cityId: s.filters.cityId, source: s.citySource };
    };
    const unchanged = cityWhenStarted(read());
    const result = await detectCity();
    if (result.kind === 'city') {
      if (unchanged(read())) setCity(result.cityId, 'gps');
    } else if (result.kind === 'no-city') {
      Alert.alert('No events near you yet', 'Your city stays as it is. You can pick one below.');
    } else {
      // No fix (services off, timeout): nothing was detected, so don't claim location is on
      // (same as onboarding). Turning the switch on again retries.
      setUseLocation(false);
      Alert.alert("Couldn't get your location", 'Your city stays as it is. Try again later.');
    }
  };

  const onToggle = async (next: boolean) => {
    if (!next) {
      setUseLocation(false);
      return;
    }
    let state = permission ?? (await locationPermission());
    if (state === 'undetermined' || state === 'denied') state = await requestLocationPermission();
    setPermission(state);
    if (state === 'granted') {
      setUseLocation(true);
      await applyLocation();
    } else if (state === 'blocked') {
      Alert.alert(
        'Location is off for Timeleft',
        'Turn it on in your phone settings to find events near you.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      );
    }
  };

  const cityName =
    cityId === null
      ? 'All cities'
      : (buildFilterOptions(data ?? []).cities.find((c) => c.id === cityId)?.name ??
        KNOWN_CITIES[cityId]?.name ??
        'Unknown city');

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="display" accessibilityRole="header" style={styles.title}>
          Settings
        </Text>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Icon name="location" size={20} color={theme.colors.text.secondary} />
            <View style={styles.rowText}>
              <Text variant="bodyStrong">Use my location</Text>
              <Text variant="meta" color="secondary" testID="location-caption">
                {permission === 'blocked'
                  ? 'Location access is off in your phone settings.'
                  : cityFollowsDevice
                    ? `Your city: ${cityName}. Updated to the nearest city each time you open the app.`
                    : 'Picks the nearest city each time you open the app. To revoke access, use your phone settings.'}
              </Text>
            </View>
            <Switch
              value={locationOn}
              onValueChange={onToggle}
              trackColor={{ true: theme.colors.action.primary, false: theme.colors.bg.track }}
              accessibilityLabel="Use my location"
              testID="location-switch"
            />
          </View>

          {/* While the city follows the device a manual picker here would be contradictory
              (user test feedback). It returns when the switch is off or no GPS city was found. */}
          {cityFollowsDevice ? null : (
            <PressableScale
              onPress={() => router.push('/city-picker')}
              accessibilityRole="button"
              accessibilityLabel={`City: ${cityName}${citySource ? `, ${SOURCE_LABEL[citySource]}` : ''}. Change city`}
              style={styles.row}
              testID="settings-city"
            >
              <Icon name="discover" size={20} color={theme.colors.text.secondary} />
              <View style={styles.rowText}>
                <Text variant="bodyStrong">City</Text>
                <Text variant="meta" color="secondary">
                  {cityName}
                  {citySource && cityId !== null ? ` · ${SOURCE_LABEL[citySource]}` : ''}
                </Text>
              </View>
              <Icon name="chevronDown" size={18} color={theme.colors.text.secondary} />
            </PressableScale>
          )}
        </Card>

        <Card style={styles.card}>
          <PressableScale
            // The tabs gate redirects to the welcome screen once `onboarded` is false.
            onPress={replayWelcome}
            accessibilityRole="button"
            accessibilityLabel="Replay welcome"
            accessibilityHint="Shows the welcome screens again"
            style={styles.row}
            testID="replay-welcome"
          >
            <Icon name="other" size={20} color={theme.colors.text.secondary} />
            <View style={styles.rowText}>
              <Text variant="bodyStrong">Replay welcome</Text>
              <Text variant="meta" color="secondary">
                See the onboarding again
              </Text>
            </View>
          </PressableScale>
        </Card>

        <Text variant="caption" color="secondary" align="center">
          Version {Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const createStyles = ({ size, space }: Theme) =>
  StyleSheet.create({
    content: { paddingHorizontal: size.screenGutter, paddingBottom: space.xxl, gap: space.xl },
    title: { paddingTop: space.xl },
    card: { gap: space.xl },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.minTouch },
    rowText: { flex: 1, gap: 2 },
  });
