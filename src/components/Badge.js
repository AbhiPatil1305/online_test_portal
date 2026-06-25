import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const Badge = ({ text, variant = 'default', size = 'sm' }) => {
  const { theme } = useTheme();
  const colors = theme.colors;

  const getColors = () => {
    switch (variant) {
      case 'active':
      case 'passed':
      case 'success':
        return { bg: `${colors.success}20`, text: colors.success };
      case 'inactive':
      case 'draft':
        return { bg: `${colors.textTertiary}20`, text: colors.textTertiary };
      case 'disabled':
      case 'failed':
      case 'danger':
        return { bg: `${colors.error}20`, text: colors.error };
      case 'upcoming':
      case 'info':
        return { bg: `${colors.info}20`, text: colors.info };
      case 'completed':
        return { bg: `${colors.secondary}20`, text: colors.secondary };
      case 'warning':
        return { bg: `${colors.warning}20`, text: colors.warning };
      case 'primary':
        return { bg: `${colors.primary}20`, text: colors.primary };
      default:
        return { bg: `${colors.textTertiary}20`, text: colors.textSecondary };
    }
  };

  const badgeColors = getColors();
  const fontSize = size === 'sm' ? SIZES.xs : SIZES.sm;
  const padding = size === 'sm' 
    ? { paddingHorizontal: 8, paddingVertical: 3 } 
    : { paddingHorizontal: 10, paddingVertical: 5 };

  return (
    <View style={[styles.badge, padding, { backgroundColor: badgeColors.bg }]}>
      <Text style={[styles.text, { color: badgeColors.text, fontSize }]}>
        {text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    ...FONTS.semiBold,
    textTransform: 'capitalize',
  },
});

export default Badge;
