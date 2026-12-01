import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { usePrefsStore } from '@/features/onboarding/prefsStore';
import { fontFamily, Icon, useTheme, type IconName } from '@/shared/ui';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: ColorValue }) => <Icon name={icon} size={24} color={color} />,
});

export default function TabLayout() {
  const { colors } = useTheme();
  const onboarded = usePrefsStore((s) => s.onboarded);

  // First launch (D8). Lives here, not in the root, so deep links to an event skip onboarding.
  // The splash screen stays up until prefs have loaded, so returning users never see a flash.
  if (!onboarded) return <Redirect href="/onboarding/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarStyle: {
          backgroundColor: colors.bg.canvas,
          borderTopColor: colors.border.hairline,
        },
        tabBarLabelStyle: { fontFamily: fontFamily.sansMedium, fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={tab('Discover', 'discover')} />
      <Tabs.Screen name="bookings" options={tab('My bookings', 'bookings')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings')} />
    </Tabs>
  );
}
