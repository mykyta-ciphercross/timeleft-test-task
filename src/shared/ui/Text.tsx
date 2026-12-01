import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme, type Colors, type TextVariant } from './theme';

type TextColor = keyof Colors['text'] | 'onPrimary' | 'error' | 'almostFull';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: TextColor;
  align?: 'left' | 'center' | 'right';
}

/** The only text component in the app: applies a typography token + colour token. */
export function Text({
  variant = 'body',
  color = 'primary',
  align,
  style,
  maxFontSizeMultiplier,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const token = theme.text[variant];
  const resolvedColor =
    color === 'onPrimary'
      ? theme.colors.action.onPrimary
      : color === 'error'
        ? theme.colors.feedback.error
        : color === 'almostFull'
          ? theme.colors.status.almostFull
          : theme.colors.text[color];

  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? token.maxFontSizeMultiplier}
      style={[token.style, { color: resolvedColor }, align && { textAlign: align }, style]}
    />
  );
}
