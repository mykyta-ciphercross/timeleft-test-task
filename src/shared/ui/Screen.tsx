import { StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useThemedStyles, type Theme } from './theme';

export interface ScreenProps extends ViewProps {
  /** Safe-area edges to inset. Tabs screens skip `bottom` (the tab bar handles it). */
  edges?: Edge[];
  /** Apply the 16 pt horizontal gutter. Lists usually handle their own padding. */
  padded?: boolean;
}

/** Cream canvas + safe area — the base of every screen. */
export function Screen({ edges = ['top'], padded = false, style, children, ...rest }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <SafeAreaView edges={edges} style={styles.root}>
      <View {...rest} style={[styles.content, padded && styles.padded, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const createStyles = ({ colors, size }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg.canvas },
    content: { flex: 1 },
    padded: { paddingHorizontal: size.screenGutter },
  });
