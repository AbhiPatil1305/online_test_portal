import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import { leaderboardService } from '../services/api';

const LeaderboardScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [filter, setFilter] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [leaderboardData, setLeaderboardData] = useState([]);

  const loadLeaderboard = async () => {
    try {
      const { data, error } = await leaderboardService.getAll();
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load leaderboard.');
      } else {
        setLeaderboardData(data || []);
      }
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const filters = [
    { key: 'daily', label: 'Daily' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
  ];

  const getMedalColor = (rank) => {
    switch (rank) {
      case 1: return '#FFD700';
      case 2: return '#C0C0C0';
      case 3: return '#CD7F32';
      default: return colors.textTertiary;
    }
  };

  const getMedalIcon = (rank) => {
    if (rank <= 3) return 'medal';
    return 'trophy-outline';
  };

  const getInitials = (name) => {
    if (!name) return '??';
    return name.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getFirstName = (name) => {
    if (!name) return 'Pending';
    return name.split(' ')[0];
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
        title="Leaderboard"
        subtitle="Top performing students"
      />

      {/* Filter Tabs */}
      <View style={[styles.filterRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.filterTab,
              filter === f.key && { backgroundColor: colors.primary },
            ]}
            onPress={() => setFilter(f.key)}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === f.key ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Top 3 Podium */}
      <View style={styles.podiumContainer}>
        {/* 2nd Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.podiumAvatar, { backgroundColor: '#C0C0C0' }]}>
            <Text style={styles.podiumAvatarText}>
              {getInitials(leaderboardData[1]?.studentName)}
            </Text>
          </View>
          <Ionicons name="medal" size={20} color="#C0C0C0" />
          <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
            {getFirstName(leaderboardData[1]?.studentName)}
          </Text>
          <Text style={[styles.podiumScore, { color: colors.primary }]}>
            {leaderboardData[1]?.percentage ? `${leaderboardData[1].percentage}%` : '-'}
          </Text>
          <View style={[styles.podiumBar, styles.podiumBar2, { backgroundColor: `${colors.primary}30` }]} />
        </View>

        {/* 1st Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.crownContainer]}>
            <Ionicons name="star" size={24} color="#FFD700" />
          </View>
          <View style={[styles.podiumAvatar, styles.podiumAvatarFirst, { backgroundColor: '#FFD700' }]}>
            <Text style={[styles.podiumAvatarText, { fontSize: 18 }]}>
              {getInitials(leaderboardData[0]?.studentName)}
            </Text>
          </View>
          <Ionicons name="medal" size={24} color="#FFD700" />
          <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
            {getFirstName(leaderboardData[0]?.studentName)}
          </Text>
          <Text style={[styles.podiumScore, styles.podiumScoreFirst, { color: colors.primary }]}>
            {leaderboardData[0]?.percentage ? `${leaderboardData[0].percentage}%` : '-'}
          </Text>
          <View style={[styles.podiumBar, styles.podiumBar1, { backgroundColor: `${colors.primary}40` }]} />
        </View>

        {/* 3rd Place */}
        <View style={styles.podiumItem}>
          <View style={[styles.podiumAvatar, { backgroundColor: '#CD7F32' }]}>
            <Text style={styles.podiumAvatarText}>
              {getInitials(leaderboardData[2]?.studentName)}
            </Text>
          </View>
          <Ionicons name="medal" size={20} color="#CD7F32" />
          <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
            {getFirstName(leaderboardData[2]?.studentName)}
          </Text>
          <Text style={[styles.podiumScore, { color: colors.primary }]}>
            {leaderboardData[2]?.percentage ? `${leaderboardData[2].percentage}%` : '-'}
          </Text>
          <View style={[styles.podiumBar, styles.podiumBar3, { backgroundColor: `${colors.primary}20` }]} />
        </View>
      </View>

      {/* Full Rankings */}
      <View style={[styles.rankingsSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rankingsHeader}>
          <Ionicons name="list" size={20} color={colors.primary} />
          <Text style={[styles.rankingsTitle, { color: colors.text }]}>Full Rankings</Text>
        </View>

        {/* Table Header */}
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.thRank, { color: colors.textTertiary }]}>Rank</Text>
          <Text style={[styles.thName, { color: colors.textTertiary }]}>Student</Text>
          <Text style={[styles.thMarks, { color: colors.textTertiary }]}>Marks</Text>
          <Text style={[styles.thPercent, { color: colors.textTertiary }]}>%</Text>
        </View>

        {leaderboardData.map((entry, index) => (
          <View
            key={entry.id || index}
            style={[
              styles.tableRow,
              index < leaderboardData.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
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
              <Text style={[styles.testsText, { color: colors.textTertiary }]}>
                {entry.testsGiven} tests
              </Text>
            </View>
            <Text style={[styles.tdMarks, { color: colors.text }]}>{entry.marks}</Text>
            <View style={styles.tdPercent}>
              <Text style={[styles.percentText, {
                color: entry.percentage >= 80 ? colors.success :
                       entry.percentage >= 60 ? colors.warning : colors.error,
              }]}>
                {entry.percentage}%
              </Text>
            </View>
          </View>
        ))}

        {leaderboardData.length === 0 && (
          <View style={{ paddingVertical: 24, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>No leaderboard data available</Text>
          </View>
        )}
      </View>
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
  filterRow: {
    flexDirection: 'row',
    borderRadius: SIZES.radius,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
  },
  filterText: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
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
  podiumBar1: {
    height: 80,
  },
  podiumBar2: {
    height: 60,
  },
  podiumBar3: {
    height: 45,
  },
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
  thRank: { width: 50, fontSize: SIZES.xs, ...FONTS.semiBold },
  thName: { flex: 1, fontSize: SIZES.xs, ...FONTS.semiBold },
  thMarks: { width: 60, fontSize: SIZES.xs, ...FONTS.semiBold, textAlign: 'center' },
  thPercent: { width: 50, fontSize: SIZES.xs, ...FONTS.semiBold, textAlign: 'right' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  tdRank: {
    width: 50,
  },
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
  tdName: {
    flex: 1,
  },
  nameText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  testsText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  tdMarks: {
    width: 60,
    fontSize: SIZES.md,
    ...FONTS.semiBold,
    textAlign: 'center',
  },
  tdPercent: {
    width: 50,
    alignItems: 'flex-end',
  },
  percentText: {
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
});

export default LeaderboardScreen;
