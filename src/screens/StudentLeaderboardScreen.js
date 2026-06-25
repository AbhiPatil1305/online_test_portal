import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import { leaderboardService } from '../services/api';

const StudentLeaderboardScreen = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  const [loading, setLoading] = useState(true);
  const [leaderboardList, setLeaderboardList] = useState([]);
  const [activeTab, setActiveTab] = useState('Weekly'); // For tab selector UI compatibility

  const loadLeaderboard = async () => {
    try {
      const { data, error } = await leaderboardService.getAll();
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load leaderboard.');
      } else {
        const mapped = (data || []).map(item => ({
          rank: item.rank,
          name: item.studentName,
          score: `${item.marks}/${item.totalPossible}`,
          percentage: `${item.percentage}%`,
          studentId: item.id,
          isCurrentUser: item.id === user?.id,
        }));
        setLeaderboardList(mapped);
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

  const boardData = leaderboardList;

  // Find logged-in user rank
  const currentUserRank = boardData.find(item => item.isCurrentUser || item.name === user?.name);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' },
        ]}
        showsVerticalScrollIndicator={true}
      >
        <ScreenHeader
          title="Leaderboard"
          subtitle="Compete with fellow students and reach the top rankings."
        />

        {/* User Current Rank Bar */}
        {currentUserRank && (
          <View style={[styles.myRankCard, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
            <View style={styles.myRankHeader}>
              <View style={styles.rankIconWrapper}>
                <Ionicons name="ribbon" size={24} color="#FFFFFF" />
              </View>
              <View style={styles.myRankDetails}>
                <Text style={styles.myRankTitle}>Your Rank: #{currentUserRank.rank}</Text>
                <Text style={styles.myRankSubtitle}>
                  Current Score: {currentUserRank.score} ({currentUserRank.percentage})
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Duration Tabs */}
        <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {['Daily', 'Weekly', 'Monthly'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabButton,
                activeTab === tab && { backgroundColor: colors.primary },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === tab ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Leaderboard List */}
        <View style={[styles.boardCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {boardData.map((item, index) => {
            const isMe = item.isCurrentUser || item.name === user?.name;

            // Define rank styling for top 3
            let rankColor = colors.text;
            let rankBg = colors.border;
            if (item.rank === 1) {
              rankColor = '#FFE082'; // Gold
              rankBg = '#FFB300';
            } else if (item.rank === 2) {
              rankColor = '#CFD8DC'; // Silver
              rankBg = '#78909C';
            } else if (item.rank === 3) {
              rankColor = '#D7CCC8'; // Bronze
              rankBg = '#8D6E63';
            }

            return (
              <View
                key={index}
                style={[
                  styles.boardItem,
                  isMe && { backgroundColor: `${colors.primary}12` },
                  index < boardData.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
                ]}
              >
                {/* Rank Indicator */}
                <View style={[styles.rankCircle, { backgroundColor: rankBg }]}>
                  <Text style={[styles.rankNumber, { color: item.rank <= 3 ? '#FFFFFF' : colors.text }]}>
                    {item.rank}
                  </Text>
                </View>

                {/* Student Name */}
                <View style={styles.nameContainer}>
                  <Text style={[styles.studentNameText, { color: colors.text }, isMe && styles.boldText]}>
                    {item.name} {isMe && '(You)'}
                  </Text>
                  <Text style={[styles.scoreText, { color: colors.textSecondary }]}>
                    Score: {item.score}
                  </Text>
                </View>

                {/* Percentage */}
                <Text style={[styles.percentageText, { color: colors.primary }, isMe && styles.boldText]}>
                  {item.percentage}
                </Text>
              </View>
            );
          })}
          {boardData.length === 0 && (
            <View style={{ paddingVertical: 32, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>No leaderboard data available</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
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
  myRankCard: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  myRankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  myRankDetails: {
    flex: 1,
  },
  myRankTitle: {
    fontSize: SIZES.base,
    color: '#FFFFFF',
    ...FONTS.bold,
  },
  myRankSubtitle: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.85)',
    ...FONTS.medium,
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: SIZES.radius - 2,
    alignItems: 'center',
  },
  tabText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  boardCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  boardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 14,
  },
  rankCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  nameContainer: {
    flex: 1,
  },
  studentNameText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  scoreText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  percentageText: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  boldText: {
    ...FONTS.bold,
  },
});

export default StudentLeaderboardScreen;
