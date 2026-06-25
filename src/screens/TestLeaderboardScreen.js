import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import { leaderboardService } from '../services/api';

const TestLeaderboardScreen = ({ route, navigation }) => {
  const { testId, testTitle } = route.params || {};
  const { theme } = useTheme();
  const colors = theme.colors;
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    loadLeaderboard();
  }, [testId]);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const { data, error } = await leaderboardService.getByTest(testId);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load leaderboard.');
      } else {
        setEntries(data || []);
      }
    } catch (err) {
      console.error('Error fetching test leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getMedalColor = (rank) => {
    switch (rank) {
      case 1: return '#FFD700';
      case 2: return '#C0C0C0';
      case 3: return '#CD7F32';
      default: return colors.textTertiary;
    }
  };

  const getInitials = (name) => {
    if (!name) return '??';
    return name.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatTime = (secs) => {
    if (!secs) return '-';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={true}
      bounces={true}
    >
      <ScreenHeader
        title={`Leaderboard`}
        subtitle={testTitle || 'Test Results'}
      />

      {/* Top 3 Podium */}
      {entries.length >= 1 && (
        <View style={styles.podiumContainer}>
          {/* 2nd Place */}
          {entries.length >= 2 ? (
            <View style={styles.podiumItem}>
              <View style={[styles.podiumAvatar, { backgroundColor: '#C0C0C0' }]}>
                <Text style={styles.podiumAvatarText}>
                  {getInitials(entries[1]?.studentName)}
                </Text>
              </View>
              <Ionicons name="medal" size={20} color="#C0C0C0" />
              <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
                {entries[1]?.studentName?.split(' ')[0]}
              </Text>
              <Text style={[styles.podiumScore, { color: colors.primary }]}>
                {entries[1]?.marks}/{entries[1]?.totalMarks}
              </Text>
              <View style={[styles.podiumBar, styles.podiumBar2, { backgroundColor: `${colors.primary}30` }]} />
            </View>
          ) : (
            <View style={styles.podiumItem} />
          )}

          {/* 1st Place */}
          <View style={styles.podiumItem}>
            <View style={styles.crownContainer}>
              <Ionicons name="star" size={24} color="#FFD700" />
            </View>
            <View style={[styles.podiumAvatar, styles.podiumAvatarFirst, { backgroundColor: '#FFD700' }]}>
              <Text style={[styles.podiumAvatarText, { fontSize: 18 }]}>
                {getInitials(entries[0]?.studentName)}
              </Text>
            </View>
            <Ionicons name="medal" size={24} color="#FFD700" />
            <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
              {entries[0]?.studentName?.split(' ')[0]}
            </Text>
            <Text style={[styles.podiumScore, styles.podiumScoreFirst, { color: colors.primary }]}>
              {entries[0]?.marks}/{entries[0]?.totalMarks}
            </Text>
            <View style={[styles.podiumBar, styles.podiumBar1, { backgroundColor: `${colors.primary}40` }]} />
          </View>

          {/* 3rd Place */}
          {entries.length >= 3 ? (
            <View style={styles.podiumItem}>
              <View style={[styles.podiumAvatar, { backgroundColor: '#CD7F32' }]}>
                <Text style={styles.podiumAvatarText}>
                  {getInitials(entries[2]?.studentName)}
                </Text>
              </View>
              <Ionicons name="medal" size={20} color="#CD7F32" />
              <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
                {entries[2]?.studentName?.split(' ')[0]}
              </Text>
              <Text style={[styles.podiumScore, { color: colors.primary }]}>
                {entries[2]?.marks}/{entries[2]?.totalMarks}
              </Text>
              <View style={[styles.podiumBar, styles.podiumBar3, { backgroundColor: `${colors.primary}20` }]} />
            </View>
          ) : (
            <View style={styles.podiumItem} />
          )}
        </View>
      )}

      {/* Full Rankings Table */}
      <View style={[styles.rankingsSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rankingsHeader}>
          <Ionicons name="trophy" size={20} color={colors.primary} />
          <Text style={[styles.rankingsTitle, { color: colors.text }]}>
            All Results ({entries.length} students)
          </Text>
        </View>

        {/* Table Header */}
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.thRank, { color: colors.textTertiary }]}>Rank</Text>
          <Text style={[styles.thName, { color: colors.textTertiary }]}>Student</Text>
          <Text style={[styles.thMarks, { color: colors.textTertiary }]}>Score</Text>
          <Text style={[styles.thTime, { color: colors.textTertiary }]}>Time</Text>
          <Text style={[styles.thPercent, { color: colors.textTertiary }]}>%</Text>
        </View>

        {entries.map((entry, index) => (
          <View
            key={entry.id || index}
            style={[
              styles.tableRow,
              index < entries.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
              entry.rank <= 3 && { backgroundColor: `${getMedalColor(entry.rank)}08` },
            ]}
          >
            <View style={styles.tdRank}>
              {entry.rank <= 3 ? (
                <View style={[styles.medalBadge, { backgroundColor: getMedalColor(entry.rank) }]}>
                  <Text style={styles.medalText}>{entry.rank}</Text>
                </View>
              ) : (
                <Text style={[styles.rankNumber, { color: colors.textSecondary }]}>{entry.rank}</Text>
              )}
            </View>
            <View style={styles.tdName}>
              <Text style={[styles.nameText, { color: colors.text }]}>{entry.studentName}</Text>
              <Text style={[styles.collegeText, { color: colors.textTertiary }]} numberOfLines={1}>
                {entry.college || 'N/A'}
              </Text>
            </View>
            <Text style={[styles.tdMarks, { color: colors.text }]}>
              {entry.marks}/{entry.totalMarks}
            </Text>
            <Text style={[styles.tdTime, { color: colors.textTertiary }]}>
              {formatTime(entry.timeTaken)}
            </Text>
            <View style={styles.tdPercent}>
              <Text style={[styles.percentText, {
                color: entry.percentage >= 80 ? colors.success :
                       entry.percentage >= 60 ? colors.warning : colors.error,
              }]}>
                {entry.percentage}%
              </Text>
              {entry.resultStatus === 'passed' ? (
                <Ionicons name="checkmark-circle" size={12} color={colors.success} />
              ) : (
                <Ionicons name="close-circle" size={12} color={colors.error} />
              )}
            </View>
          </View>
        ))}

        {entries.length === 0 && (
          <View style={{ paddingVertical: 32, alignItems: 'center' }}>
            <Ionicons name="trophy-outline" size={40} color={colors.textTertiary} />
            <Text style={{ color: colors.textSecondary, marginTop: 12, ...FONTS.medium }}>
              No submissions yet for this test.
            </Text>
          </View>
        )}
      </View>

      {/* Return Button */}
      <Button
        title="Return to Dashboard"
        variant="primary"
        onPress={() => {
          if (user?.role === 'admin') {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Dashboard' }],
            });
          } else {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Home' }],
            });
          }
        }}
        style={{ marginTop: 20 }}
        icon={<Ionicons name="home-outline" size={18} color="#FFFFFF" />}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: SIZES.padding,
    paddingBottom: 48,
    flexGrow: 1,
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    paddingHorizontal: 16,
    gap: 8,
  },
  podiumItem: {
    flex: 1,
    alignItems: 'center',
  },
  crownContainer: {
    marginBottom: 4,
  },
  podiumAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  podiumAvatarFirst: {
    width: 60,
    height: 60,
    borderRadius: 20,
  },
  podiumAvatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    ...FONTS.bold,
  },
  podiumName: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
    marginTop: 4,
  },
  podiumScore: {
    fontSize: SIZES.md,
    ...FONTS.bold,
    marginTop: 2,
  },
  podiumScoreFirst: {
    fontSize: SIZES.lg,
  },
  podiumBar: {
    width: '100%',
    borderTopLeftRadius: SIZES.radiusSm,
    borderTopRightRadius: SIZES.radiusSm,
    marginTop: 8,
  },
  podiumBar1: { height: 80 },
  podiumBar2: { height: 60 },
  podiumBar3: { height: 45 },
  rankingsSection: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    borderWidth: 1,
  },
  rankingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  rankingsTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  thRank: { width: 45, fontSize: SIZES.xs, ...FONTS.semiBold },
  thName: { flex: 1, fontSize: SIZES.xs, ...FONTS.semiBold },
  thMarks: { width: 60, fontSize: SIZES.xs, ...FONTS.semiBold, textAlign: 'center' },
  thTime: { width: 55, fontSize: SIZES.xs, ...FONTS.semiBold, textAlign: 'center' },
  thPercent: { width: 50, fontSize: SIZES.xs, ...FONTS.semiBold, textAlign: 'right' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  tdRank: { width: 45 },
  medalBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  medalText: {
    color: '#FFFFFF',
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  rankNumber: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
    paddingLeft: 8,
  },
  tdName: { flex: 1 },
  nameText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  collegeText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  tdMarks: {
    width: 60,
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
    textAlign: 'center',
  },
  tdTime: {
    width: 55,
    fontSize: SIZES.xs,
    ...FONTS.medium,
    textAlign: 'center',
  },
  tdPercent: {
    width: 50,
    alignItems: 'flex-end',
  },
  percentText: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
});

export default TestLeaderboardScreen;
