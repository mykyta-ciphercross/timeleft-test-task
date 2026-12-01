import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

type SymbolName = Extract<ComponentProps<typeof SymbolView>['name'], { ios?: unknown }>;

/**
 * One registry for every icon in the app: SF Symbols on iOS, Material Symbols on Android/web.
 * Screens refer to icons by meaning ("share"), never by platform name.
 */
export const icons = {
  // Event types (design-system §1.3)
  dinner: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  drink: { ios: 'wineglass', android: 'wine_bar', web: 'wine_bar' },
  run: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  other: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  // Tabs
  discover: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  bookings: { ios: 'ticket', android: 'confirmation_number', web: 'confirmation_number' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  // Actions & info
  arrowRight: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  filter: { ios: 'line.3.horizontal.decrease', android: 'tune', web: 'tune' },
  sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  people: { ios: 'person.2', android: 'group', web: 'group' },
  offline: { ios: 'wifi.slash', android: 'cloud_off', web: 'cloud_off' },
} as const satisfies Record<string, SymbolName>;

export type IconName = keyof typeof icons;

export interface IconProps {
  name: IconName;
  size?: number;
  color: ColorValue;
}

/** Decorative by default — the surrounding control carries the accessibility label. */
export function Icon({ name, size = 24, color }: IconProps) {
  return (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={color}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
