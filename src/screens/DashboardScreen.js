import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import StatCard from '../components/StatCard';
import ScreenHeader from '../components/ScreenHeader';
import { dashboardService } from '../services/api';

const { width } = Dimensions.get('window');

const DashboardScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeTests: 0,
    testsCompleted: 0,
    todayAttempts: 0,
    averageScore: 0,
    todayTopper: { name: 'None', score: 0, test: 'No attempts yet' }
  });
  const [activities, setActivities] = useState([]);

  const loadDashboardData = async () => {
    try {
      const statsRes = await dashboardService.getStats();
      const actsRes = await dashboardService.getRecentActivities();
      
      if (statsRes.data) {
        setStats(prev => ({
          ...prev,
          ...statsRes.data,
          // Fallback or custom logic for todayTopper if not retrieved in simple stats
          todayTopper: statsRes.data.todayTopper || prev.todayTopper
        }));
      }
      if (actsRes.data) {
        setActivities(actsRes.data);
      }
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'test_completed': return 'trophy';
      case 'student_registered': return 'person-add';
      case 'test_created': return 'create';
      case 'announcement': return 'megaphone';
      case 'result_published': return 'stats-chart';
      default: return 'ellipse';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'test_completed': return colors.warning;
      case 'student_registered': return colors.success;
      case 'test_created': return colors.primary;
      case 'announcement': return colors.info;
      case 'result_published': return colors.secondary;
      default: return colors.textSecondary;
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={true}
      bounces={true}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <ScreenHeader
        title="Dashboard"
        subtitle="Welcome back, Admin 👋"
      />

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          icon="people"
          gradientIndex={0}
        />
        <StatCard
          title="Active Tests"
          value={stats.activeTests}
          icon="document-text"
          gradientIndex={1}
        />
        <StatCard
          title="Tests Completed"
          value={stats.testsCompleted}
          icon="checkmark-done-circle"
          gradientIndex={2}
        />
        <StatCard
          title="Today's Attempts"
          value={stats.todayAttempts}
          icon="trending-up"
          gradientIndex={3}
        />
        <StatCard
          title="Average Score"
          value={`${stats.averageScore}%`}
          icon="analytics"
          gradientIndex={4}
        />
        <StatCard
          title="Today's Topper"
          value={stats.todayTopper.score + '%'}
          icon="medal"
          gradientIndex={5}
          subtitle={`${stats.todayTopper.name} • ${stats.todayTopper.test}`}
        />
      </View>

      {/* Recent Activities */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="time" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activities</Text>
        </View>

        {activities.map((activity, index) => (
          <View
            key={activity.id}
            style={[
              styles.activityItem,
              index < activities.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
            ]}
          >
            <View style={[styles.activityIcon, { backgroundColor: `${getActivityColor(activity.type)}15` }]}>
              <Ionicons
                name={getActivityIcon(activity.type)}
                size={18}
                color={getActivityColor(activity.type)}
              />
            </View>
            <View style={styles.activityContent}>
              <Text style={[styles.activityMessage, { color: colors.text }]}>
                {activity.message}
              </Text>
              <Text style={[styles.activityTime, { color: colors.textTertiary }]}>
                {activity.time}
              </Text>
            </View>
          </View>
        ))}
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  section: {
    borderRadius: SIZES.radiusLg,
    padding: 20,
    borderWidth: 1,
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
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityContent: {
    flex: 1,
  },
  activityMessage: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    marginBottom: 2,
  },
  activityTime: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
  },
});

export default DashboardScreen;
