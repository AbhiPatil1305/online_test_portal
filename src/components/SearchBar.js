import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const SearchBar = ({ value, onChangeText, placeholder = 'Search...' }) => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <View style={[styles.container, {
      backgroundColor: colors.surface,
      borderColor: colors.border,
    }]}>
      <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
      <TextInput
        style={[styles.input, { color: colors.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
      />
      {value ? (
        <Ionicons
          name="close-circle"
          size={20}
          color={colors.textTertiary}
          onPress={() => onChangeText('')}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: SIZES.md,
    ...FONTS.regular,
    paddingVertical: 0,
  },
});

export default SearchBar;
