import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const ScreenHeader = ({ title, subtitle, rightComponent }) => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {rightComponent && (
        <View style={styles.rightContainer}>
          {rightComponent}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 8,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
  },
  subtitle: {
    fontSize: SIZES.md,
    ...FONTS.regular,
    marginTop: 4,
  },
  rightContainer: {
    marginLeft: 16,
  },
});

export default ScreenHeader;
