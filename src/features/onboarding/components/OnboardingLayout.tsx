import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

export const ONBOARDING_STEPS = 3;

const STEP_BY_ROUTE: Record<string, number> = {
  welcome: 1,
  location: 2,
  city: 3,
};

/** Progress step for the current onboarding route ("/onboarding/city" → 3). */
export function onboardingStep(pathname: string): number {
  const last = pathname.split('/').filter(Boolean).pop() ?? '';
  return STEP_BY_ROUTE[last] ?? 1;
}

/**
 * Timeleft-style onboarding step (design-system §4.4): serif headline with one italic accent
 * word, body, and choices / actions at the bottom. The progress bar is drawn once by
 * `src/app/onboarding/_layout.tsx`, above the stack, so it doesn't move between steps.
 */
export function OnboardingLayout({
  title,
  accent,
  subtitle,
  children,
  footer,
}: {
  title: string;
  /** Italic accent word(s) after the title: "Meet new people *every week*". */
  accent: string;
  subtitle?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    // Top inset is handled by the onboarding layout (above the progress bar).
    <Screen edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="display" accessibilityRole="header">
          {title} <Text variant="displayItalic">{accent}</Text>
        </Text>
        {subtitle ? (
          <Text variant="body" color="secondary">
            {subtitle}
          </Text>
        ) : null}
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Screen>
  );
}

const createStyles = ({ size, space }: Theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: size.screenGutter,
      paddingTop: space.huge,
      paddingBottom: space.xxl,
      gap: space.xl,
    },
    footer: { paddingHorizontal: size.screenGutter, paddingBottom: space.l, gap: space.m },
  });
