import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import { resultsService } from '../services/api';

const TestHistoryScreen = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  const [loading, setLoading] = useState(true);
  const [historyList, setHistoryList] = useState([]);

  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [scoreRange, setScoreRange] = useState('All');

  const loadHistory = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await resultsService.getByStudentId(user.id);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load test history.');
      } else {
        const mapped = (data || []).map(r => {
          const testDate = new Date(r.submitted_at);
          const monthName = testDate.toLocaleString('en-IN', { month: 'long' });
          return {
            id:          r.id,
            title:       r.test?.title || 'Unknown Test',
            subject:     r.test?.subject || 'General',
            date:        testDate.toLocaleDateString('en-IN'),
            score:       `${r.score}/${r.total_marks}`,
            percentage:  r.percentage,
            month:       monthName,
          };
        });
        setHistoryList(mapped);
      }
    } catch (err) {
      console.error('Error fetching test history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user?.id]);

  // Compute unique subjects and months from the history list dynamically
  const subjects = ['All', ...new Set(historyList.map(item => item.subject).filter(Boolean))];
  const months = ['All', ...new Set(historyList.map(item => item.month).filter(Boolean))];
  const scoreRanges = ['All', '>= 80%', '60% - 80%', '< 60%'];

  const filteredHistory = historyList.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.subject.toLowerCase().includes(search.toLowerCase());

    const matchesSubject = selectedSubject === 'All' || item.subject === selectedSubject;
    const matchesMonth = selectedMonth === 'All' || item.month === selectedMonth;

    let matchesScore = true;
    if (scoreRange === '>= 80%') {
      matchesScore = item.percentage >= 80;
    } else if (scoreRange === '60% - 80%') {
      matchesScore = item.percentage >= 60 && item.percentage < 80;
    } else if (scoreRange === '< 60%') {
      matchesScore = item.percentage < 60;
    }

    return matchesSearch && matchesSubject && matchesMonth && matchesScore;
  });

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Filters & Header Bar */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' },
        ]}
        showsVerticalScrollIndicator={true}
      >
        <ScreenHeader
          title="Test History"
          subtitle="Explore all tests attempted in the past with scores."
        />

        {/* Search Input */}
        <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search by test name or subject..."
            placeholderTextColor={colors.textTertiary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Section */}
        <View style={[styles.filterBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.filterTitle, { color: colors.text }]}>Filters</Text>

          {/* Subject Filter */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Subject</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {subjects.map((sub) => (
              <TouchableOpacity
                key={sub}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selectedSubject === sub ? colors.primary : colors.border,
                    borderColor: selectedSubject === sub ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedSubject(sub)}
              >
                <Text style={[styles.chipText, { color: selectedSubject === sub ? '#FFFFFF' : colors.text }]}>
                  {sub}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Month Filter */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Month</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {months.map((m) => (
              <TouchableOpacity
                key={m}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selectedMonth === m ? colors.primary : colors.border,
                    borderColor: selectedMonth === m ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedMonth(m)}
              >
                <Text style={[styles.chipText, { color: selectedMonth === m ? '#FFFFFF' : colors.text }]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Score Range Filter */}
          <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Score Range</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {scoreRanges.map((range) => (
              <TouchableOpacity
                key={range}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: scoreRange === range ? colors.primary : colors.border,
                    borderColor: scoreRange === range ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setScoreRange(range)}
              >
                <Text style={[styles.chipText, { color: scoreRange === range ? '#FFFFFF' : colors.text }]}>
                  {range}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* History Cards */}
        <View style={styles.historyList}>
          {filteredHistory.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No test records found matching the active filters.
              </Text>
            </View>
          ) : (
            filteredHistory.map((item) => (
              <View
                key={item.id}
                style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.historyCardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.historyCardTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[styles.historyCardSubject, { color: colors.textSecondary }]}>{item.subject}</Text>
                  </View>
                  <Badge value={`${item.percentage}%`} variant={item.percentage >= 75 ? 'success' : 'warning'} />
                </View>

                <View style={[styles.historyMetaRow, { borderTopColor: colors.border }]}>
                  <View style={styles.metaCol}>
                    <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Score</Text>
                    <Text style={[styles.metaValue, { color: colors.text }]}>{item.score}</Text>
                  </View>
                  <View style={styles.metaCol}>
                    <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Attempt Date</Text>
                    <Text style={[styles.metaValue, { color: colors.text }]}>{item.date}</Text>
                  </View>
                </View>
              </View>
            ))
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZES.md,
    ...FONTS.regular,
    padding: 0,
  },
  filterBox: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 8,
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
  },
  historyList: {
    gap: 12,
  },
  historyCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 16,
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  historyCardTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  historyCardSubject: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  historyMetaRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
    gap: 24,
  },
  metaCol: {
    flex: 1,
  },
  metaLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  emptyContainer: {
    padding: 24,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    textAlign: 'center',
  },
});

export default TestHistoryScreen;
