import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './Text';
import { useThemedStyles, type Theme } from './theme';

export interface SheetLayoutProps {
  title: string;
  /** Right side of the title row, e.g. a Clear button. */
  headerAction?: ReactNode;
  /** Fixed bottom area (Apply / Cancel). Stays visible while the body scrolls. */
  footer?: ReactNode;
  children: ReactNode;
  /** Scroll the body (long content in a fixed-height sheet). */
  scroll?: boolean;
}

/**
 * Content of a `formSheet` route (design-system §4.5). Native form sheets can't show a stack
 * header and the native footer is Android-only, so title and footer are drawn here.
 */
export function SheetLayout({ title, headerAction, footer, children, scroll }: SheetLayoutProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 16);

  return (
    <View style={[styles.root, scroll && styles.fill]}>
      <View style={styles.header}>
        <Text variant="section" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {headerAction}
      </View>
      {scroll ? (
        <ScrollView style={styles.fill} contentContainerStyle={styles.body}>
          {children}
        </ScrollView>
      ) : (
        <View style={styles.body}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: bottom }]}>{footer}</View>
      ) : (
        <View style={{ height: bottom }} />
      )}
    </View>
  );
}

const createStyles = ({ colors, size, space }: Theme) =>
  StyleSheet.create({
    root: { backgroundColor: colors.bg.canvas },
    fill: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: size.screenGutter,
      paddingTop: space.xxl,
      paddingBottom: space.m,
      minHeight: size.minTouch,
    },
    title: { flex: 1 },
    body: { paddingHorizontal: size.screenGutter, gap: space.s },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s,
      paddingHorizontal: size.screenGutter,
      paddingTop: space.m,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline,
      backgroundColor: colors.bg.canvas,
    },
  });
