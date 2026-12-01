import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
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
  /**
   * Long content: the route is a `modal` (iOS page sheet) and the body scrolls between a pinned
   * title and footer. Short content: omit, and the route is a `formSheet` with `'fitToContents'`.
   */
  scroll?: boolean;
}

/**
 * Content of a `formSheet` route (design-system §4.5). Native form sheets can't show a stack
 * header and the native footer is Android-only, so title and footer are drawn here.
 *
 * Learned in M5 (verified on iOS): inside a native `formSheet` the screen box is window-height
 * and bottom-anchored, so with a fixed detent or a ScrollView the title ends up above the sheet's
 * top edge. Short sheets use 'fitToContents' (works); scrolling sheets are `modal` routes — a native
 * page sheet on iOS — where flex layout behaves normally (Task_solution §9 fallback).
 */
export function SheetLayout({ title, headerAction, footer, children, scroll }: SheetLayoutProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  // iOS form sheets already keep content clear of the home indicator; Android doesn't.
  const bottom = Platform.OS === 'ios' ? 16 : Math.max(insets.bottom, 16);

  return (
    <View style={[styles.root, scroll && styles.fill]}>
      {/* `scroll` sheets are the `modal` routes (see modalSheetOptions in src/app/_layout.tsx);
          Android shows those full screen, so keep the title clear of the status bar. */}
      <View
        style={[
          styles.header,
          scroll && Platform.OS === 'android' && { paddingTop: insets.top + 16 },
        ]}
      >
        <Text variant="section" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {headerAction}
      </View>
      {scroll ? (
        <ScrollView style={styles.fill} contentContainerStyle={[styles.body, styles.scrollBody]}>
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
    scrollBody: { paddingBottom: space.l },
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
