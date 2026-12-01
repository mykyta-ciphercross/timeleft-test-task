import { View } from 'react-native';

import { Icon } from './Icon';
import { useTheme, type TypeTone } from './theme';

export interface TypeBubbleProps {
  tone: TypeTone;
  /** `regular` 48 pt (cards) · `large` 64 pt (details header). */
  size?: 'regular' | 'large';
}

/** Tinted circle with the event-type icon (design-system §1.3). Decorative. */
export function TypeBubble({ tone, size = 'regular' }: TypeBubbleProps) {
  const theme = useTheme();
  const diameter = size === 'large' ? theme.size.typeBubbleLarge : theme.size.typeBubble;
  const colors = theme.colors.tone[tone];

  return (
    <View
      style={{
        width: diameter,
        height: diameter,
        borderRadius: diameter / 2,
        backgroundColor: colors.bubble,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={tone} size={size === 'large' ? 32 : theme.size.typeIcon} color={colors.fg} />
    </View>
  );
}
