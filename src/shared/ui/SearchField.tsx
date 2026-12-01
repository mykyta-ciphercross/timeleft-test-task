import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from './Icon';
import { fontFamily, useTheme, useThemedStyles, type Theme } from './theme';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
}

/** 44 pt search field (design-system §4.1): white pill with a magnifier and a clear button. */
export function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
}: SearchFieldProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.root}>
      <Icon name="discover" size={18} color={colors.text.secondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="never"
        accessibilityLabel={accessibilityLabel ?? placeholder}
        maxFontSizeMultiplier={1.6}
        testID="search-input"
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search text"
          hitSlop={12}
        >
          <Icon name="close" size={16} color={colors.text.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    root: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s,
      minHeight: size.searchField,
      borderRadius: radius.search,
      paddingHorizontal: space.l,
      backgroundColor: colors.bg.surface,
    },
    input: {
      flex: 1,
      paddingVertical: space.s,
      fontFamily: fontFamily.sansRegular,
      fontSize: 16,
      color: colors.text.primary,
    },
  });
