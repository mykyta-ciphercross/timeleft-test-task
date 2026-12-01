import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import 'react-native-reanimated';

import { useBookingsStore } from '@/features/bookings/store/bookingsStore';
import { useDiscoverStore } from '@/features/events/store/discoverStore';
import { useLocationRecheck } from '@/features/location/useLocationRecheck';
import { usePrefsStore } from '@/features/onboarding/prefsStore';
import { usePersistHydrated } from '@/shared/lib/persistHydration';
import { useColdStartLinkFallback } from '@/shared/lib/useColdStartLinkFallback';
import { QueryProvider } from '@/shared/query/QueryProvider';
import { fontAssets, fontFamily, useTheme } from '@/shared/ui';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Keep the splash screen up until fonts are ready, so text never flashes in a fallback font.
SplashScreen.preventAutoHideAsync();

const PERSISTED_STORES = [useBookingsStore, usePrefsStore, useDiscoverStore];

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  // Saved data (bookings, prefs, city) loads asynchronously; hide the splash only after it has,
  // so nothing flashes its default state ("Book" on a booked event, the welcome screen…).
  const hydrated = usePersistHydrated(...PERSISTED_STORES);

  useEffect(() => {
    if ((loaded || error) && hydrated) SplashScreen.hideAsync();
  }, [loaded, error, hydrated]);

  // Always mount the navigator, even before fonts load: the splash screen hides this first frame,
  // and returning null here made Expo Router drop the initial URL of a cold-start deep link.
  // On a font error we still render: system fonts are an acceptable fallback.
  return (
    <QueryProvider>
      <RootNavigator />
    </QueryProvider>
  );
}

/**
 * Native form sheet (D13, §7). Grabber is iOS-only; no stack header inside sheets, so titles
 * and footers are drawn by SheetLayout.
 */
function sheetOptions(
  backgroundColor: string,
  detents: 'fitToContents' | number[] = 'fitToContents',
) {
  return {
    presentation: 'formSheet',
    headerShown: false,
    sheetGrabberVisible: true,
    sheetCornerRadius: 28,
    sheetAllowedDetents: detents,
    contentStyle: { backgroundColor },
  } as const;
}

/**
 * Long, scrolling sheets (filters, city picker): a `modal` route — a native page sheet on iOS,
 * swipe down to dismiss — where flex layout is reliable (see SheetLayout).
 */
function modalSheetOptions(backgroundColor: string) {
  return {
    presentation: 'modal',
    headerShown: false,
    contentStyle: { backgroundColor },
  } as const;
}

function RootNavigator() {
  useColdStartLinkFallback();
  useLocationRecheck();
  const theme = useTheme();
  const { colors } = theme;

  const navigationTheme = useMemo(() => {
    const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.action.primary,
        background: colors.bg.canvas,
        card: colors.bg.canvas,
        text: colors.text.primary,
        border: colors.border.hairline,
        notification: colors.accent.dot,
      },
    };
  }, [theme.scheme, colors]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bg.canvas } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="event/[key]"
          options={{
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: colors.text.primary,
            headerStyle: { backgroundColor: colors.bg.canvas },
            headerTitleStyle: { fontFamily: fontFamily.sansMedium, fontSize: 15 },
          }}
        />
        <Stack.Screen name="sort" options={sheetOptions(colors.bg.canvas, 'fitToContents')} />
        <Stack.Screen
          name="manage-booking"
          options={sheetOptions(colors.bg.canvas, 'fitToContents')}
        />
        <Stack.Screen name="filters" options={modalSheetOptions(colors.bg.canvas)} />
        <Stack.Screen name="city-picker" options={modalSheetOptions(colors.bg.canvas)} />
      </Stack>
    </ThemeProvider>
  );
}
