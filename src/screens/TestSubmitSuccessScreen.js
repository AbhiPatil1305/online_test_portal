import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import Button from '../components/Button';

const { width } = Dimensions.get('window');

const TestSubmitSuccessScreen = ({ route, navigation }) => {
  const {
    testTitle,
    testId,
    attemptedCount,
    totalCount,
    score = 0,
    totalMarks = 0,
    percentage = 0,
    resultStatus = 'unknown',
  } = route.params || {};

  const { theme } = useTheme();
  const colors = theme.colors;

  const isPassed = resultStatus === 'passed';
  const statusColor = isPassed ? colors.success : colors.error;
  const statusIcon = isPassed ? 'checkmark-circle' : 'close-circle';
  const statusText = isPassed ? 'PASSED' : 'FAILED';

  const handleReturnHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };

  const handleViewLeaderboard = () => {
    navigation.replace('TestLeaderboard', { testId, testTitle });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {/* Status Icon */}
        <View style={[styles.successIconWrapper, { backgroundColor: `${statusColor}15` }]}>
          <Ionicons name={statusIcon} size={54} color={statusColor} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Test Submitted Successfully</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your responses for "{testTitle}" have been evaluated.
        </Text>

        {/* Score Display */}
        <View style={[styles.scoreContainer, { backgroundColor: `${statusColor}10`, borderColor: `${statusColor}30` }]}>
          <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>Your Score</Text>
          <Text style={[styles.scoreValue, { color: statusColor }]}>
            {score} / {totalMarks}
          </Text>
          <Text style={[styles.percentageText, { color: statusColor }]}>
            {percentage}%
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Ionicons name={statusIcon} size={14} color="#FFFFFF" />
            <Text style={styles.statusBadgeText}>{statusText}</Text>
          </View>
        </View>

        {/* Test Summary details */}
        <View style={[styles.detailsContainer, { backgroundColor: colors.borderLight }]}>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Test Name</Text>
            <Text style={[styles.detailValue, { color: colors.text }]} numberOfLines={1}>
              {testTitle}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Questions Attempted</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {attemptedCount} / {totalCount}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Submission Time</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>

        {/* Buttons */}
        <Button
          title="View Test Leaderboard"
          variant="outline"
          onPress={handleViewLeaderboard}
          style={[styles.btn, { marginBottom: 12 }]}
          icon={<Ionicons name="trophy-outline" size={18} color={colors.primary} />}
        />

        <Button
          title="Return to Dashboard"
          variant="primary"
          onPress={handleReturnHome}
          style={styles.btn}
          icon={<Ionicons name="home-outline" size={18} color="#FFFFFF" />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 28,
    alignItems: 'center',
  },
  successIconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.md,
    ...FONTS.regular,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  scoreContainer: {
    width: '100%',
    borderRadius: SIZES.radius,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
  },
  scoreLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  scoreValue: {
    fontSize: 36,
    ...FONTS.bold,
    marginBottom: 4,
  },
  percentageText: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: SIZES.sm,
    ...FONTS.bold,
    letterSpacing: 1,
  },
  detailsContainer: {
    width: '100%',
    borderRadius: SIZES.radius,
    padding: 16,
    gap: 12,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  detailValue: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
    maxWidth: '60%',
  },
  btn: {
    width: '100%',
  },
});

export default TestSubmitSuccessScreen;
