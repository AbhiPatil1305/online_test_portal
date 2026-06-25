import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import { studentStatsService } from '../services/api';

const { width } = Dimensions.get('window');

const StudentDashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    testsAttempted: 0,
    highestScore: '0%',
    avgScore: '0%',
    currentRank: 'N/A',
    activeTestsCount: 0,
  });
  const [recentActivity, setRecentActivity] = useState([]);

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await studentStatsService.getStats(user.id);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load stats.');
      } else if (data) {
        setStats(data.stats);
        setRecentActivity(data.recentActivity);
      }
    } catch (err) {
      console.error('Error loading student dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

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
    >
      <ScreenHeader
        title={`Welcome, ${user?.name || 'Student'} 👋`}
        subtitle="Here is your learning & test progress overview."
      />

      {/* Quick Statistics Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.row}>
          <View style={styles.col}>
            <StatCard
              title="Tests Attempted"
              value={stats.testsAttempted.toString()}
              icon="document-text"
              color={colors.primary}
            />
          </View>
          <View style={styles.col}>
            <StatCard
              title="Highest Score"
              value={stats.highestScore}
              icon="trophy"
              color={colors.warning}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <StatCard
              title="Average Score"
              value={stats.avgScore}
              icon="analytics"
              color={colors.info}
            />
          </View>
          <View style={styles.col}>
            <StatCard
              title="Current Rank"
              value={stats.currentRank}
              icon="ribbon"
              color={colors.success}
            />
          </View>
        </View>
      </View>

      {/* Active Tests Banner Card */}
      <TouchableOpacity
        style={[styles.bannerCard, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
        onPress={() => navigation.navigate("Today's Test")}
        activeOpacity={0.9}
      >
        <View style={styles.bannerInfo}>
          <Badge value="Active" variant="success" />
          <Text style={styles.bannerTitle}>Active Tests Available</Text>
          <Text style={styles.bannerSubtitle}>
            You have {stats.activeTestsCount} test(s) available to solve today.
          </Text>
        </View>
        <View style={styles.bannerIconContainer}>
          <Ionicons name="arrow-forward-circle" size={44} color="#FFFFFF" />
        </View>
      </TouchableOpacity>

      {/* Recent Activity Section */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="time" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activity</Text>
        </View>

        <View style={styles.activityList}>
          {recentActivity.map((activity, index) => (
            <View
              key={activity.id}
              style={[
                styles.activityItem,
                index < recentActivity.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
              ]}
            >
              <View style={[styles.iconWrapper, { backgroundColor: `${activity.iconColor}15` }]}>
                <Ionicons name={activity.icon} size={20} color={activity.iconColor} />
              </View>
              <View style={styles.activityDetails}>
                <Text style={[styles.activityTitle, { color: colors.text }]} numberOfLines={1}>
                  {activity.title}
                </Text>
                <Text style={[styles.activitySubtitle, { color: colors.textSecondary }]}>
                  {activity.subtitle}
                </Text>
              </View>
              <Text style={[styles.activityTime, { color: colors.textTertiary }]}>
                {activity.time}
              </Text>
            </View>
          ))}
          {recentActivity.length === 0 && (
            <View style={{ paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>No recent activities found</Text>
            </View>
          )}
        </View>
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
  statsGrid: {
    marginBottom: 20,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  bannerCard: {
    flexDirection: 'row',
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  bannerInfo: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  bannerTitle: {
    fontSize: SIZES.lg,
    color: '#FFFFFF',
    ...FONTS.bold,
    marginTop: 6,
  },
  bannerSubtitle: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.8)',
    ...FONTS.regular,
  },
  bannerIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 10,
  },
  section: {
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  activityList: {
    gap: 16,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    gap: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityDetails: {
    flex: 1,
  },
  activityTitle: {
    fontSize: SIZES.base,
    ...FONTS.medium,
  },
  activitySubtitle: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  activityTime: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
});

export default StudentDashboardScreen;
