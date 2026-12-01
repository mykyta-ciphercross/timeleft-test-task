import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ProgressBar, Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

export const ONBOARDING_STEPS = 3;

/**
 * Timeleft-style onboarding step (design-system §4.4): gradient progress bar, serif headline
 * with one italic accent word, body, and choices / actions at the bottom.
 */
export function OnboardingLayout({
  step,
  title,
  accent,
  subtitle,
  children,
  footer,
}: {
  step: number;
  title: string;
  /** Italic accent word(s) after the title: "Meet new people *every week*". */
  accent: string;
  subtitle?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.progress}>
        <ProgressBar step={step} total={ONBOARDING_STEPS} />
      </View>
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
    progress: { paddingHorizontal: size.screenGutter, paddingTop: space.l },
    content: {
      paddingHorizontal: size.screenGutter,
      paddingTop: space.huge,
      paddingBottom: space.xxl,
      gap: space.xl,
    },
    footer: { paddingHorizontal: size.screenGutter, paddingBottom: space.l, gap: space.m },
  });
