import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const { width } = Dimensions.get('window');
const cardWidth = (width - 48) / 2;

const StatCard = ({ title, value, icon, gradientIndex = 0, subtitle }) => {
  const { theme } = useTheme();
  const colors = theme.colors;

  const gradientColors = [
    colors.cardGradient1,
    colors.cardGradient2,
    colors.cardGradient3,
    colors.cardGradient4,
    colors.cardGradient5,
    colors.cardGradient6,
  ];

  const bgColor = gradientColors[gradientIndex % gradientColors.length][0];
  const bgColorLight = gradientColors[gradientIndex % gradientColors.length][1];

  return (
    <View style={[styles.card, { backgroundColor: bgColor, width: cardWidth }]}>
      <View style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
        <Ionicons name={icon} size={22} color="#FFFFFF" />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      <View style={[styles.decoration, { backgroundColor: bgColorLight }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    minHeight: 130,
    overflow: 'hidden',
    position: 'relative',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  value: {
    fontSize: 28,
    color: '#FFFFFF',
    ...FONTS.bold,
    marginBottom: 4,
  },
  title: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.85)',
    ...FONTS.medium,
  },
  subtitle: {
    fontSize: SIZES.xs,
    color: 'rgba(255,255,255,0.7)',
    ...FONTS.regular,
    marginTop: 2,
  },
  decoration: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    opacity: 0.3,
  },
});

export default StatCard;
