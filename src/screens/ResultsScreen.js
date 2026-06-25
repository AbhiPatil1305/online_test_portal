import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import SearchBar from '../components/SearchBar';
import Badge from '../components/Badge';
import { resultsService } from '../services/api';

const ResultsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [resultsData, setResultsData] = useState([]);

  const loadResults = async () => {
    try {
      const { data, error } = await resultsService.getAll();
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load results.');
      } else {
        setResultsData(data || []);
      }
    } catch (err) {
      console.error('Error fetching results:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const filteredResults = resultsData.filter(
    (r) =>
      r.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.testName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleViewResult = (result) => {
    Alert.alert(
      `${result.studentName}'s Result`,
      `Test: ${result.testName}\nScore: ${result.score}/${result.totalMarks}\nPercentage: ${result.percentage}%\nTime Taken: ${result.timeTaken}\nRank: #${result.rank}\nStatus: ${result.status.toUpperCase()}`,
      [
        { text: 'Close', style: 'cancel' },
        {
          text: 'View Test Leaderboard',
          onPress: () => navigation.navigate('TestLeaderboard', { testId: result.testId, testTitle: result.testName }),
        },
      ]
    );
  };

  const handleExportPDF = (result) => {
    Alert.alert('Export PDF', `Exporting ${result.studentName}'s result as PDF...`);
  };

  const handleExportExcel = () => {
    Alert.alert('Export Excel', 'Exporting all results to Excel...');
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
        title="Results"
        subtitle={`${filteredResults.length} results found`}
        rightComponent={
          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: `${colors.success}15` }]}
            onPress={handleExportExcel}
          >
            <Ionicons name="download-outline" size={18} color={colors.success} />
            <Text style={[styles.exportText, { color: colors.success }]}>Excel</Text>
          </TouchableOpacity>
        }
      />

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search by student or test name..."
      />

      {filteredResults.map((result) => (
        <View
          key={result.id}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.studentInfo}>
              <View style={[styles.rankBadge, {
                backgroundColor: result.rank <= 3 ? colors.warning : colors.textTertiary
              }]}>
                <Text style={styles.rankText}>#{result.rank}</Text>
              </View>
              <View style={styles.nameSection}>
                <Text style={[styles.studentName, { color: colors.text }]}>{result.studentName}</Text>
                <Text style={[styles.testName, { color: colors.textSecondary }]}>{result.testName}</Text>
              </View>
            </View>
            <Badge text={result.status} variant={result.status} />
          </View>

          {/* Score Display */}
          <View style={[styles.scoreRow, { backgroundColor: colors.borderLight }]}>
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreLabel, { color: colors.textTertiary }]}>Score</Text>
              <Text style={[styles.scoreValue, { color: colors.text }]}>
                {result.score}/{result.totalMarks}
              </Text>
            </View>
            <View style={[styles.scoreDivider, { backgroundColor: colors.border }]} />
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreLabel, { color: colors.textTertiary }]}>Percentage</Text>
              <Text style={[styles.scoreValue, {
                color: result.percentage >= 80 ? colors.success :
                       result.percentage >= 60 ? colors.warning : colors.error
              }]}>
                {result.percentage}%
              </Text>
            </View>
            <View style={[styles.scoreDivider, { backgroundColor: colors.border }]} />
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreLabel, { color: colors.textTertiary }]}>Time</Text>
              <Text style={[styles.scoreValue, { color: colors.text }]}>{result.timeTaken}</Text>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: `${colors.info}15` }]}
              onPress={() => handleViewResult(result)}
            >
              <Ionicons name="eye-outline" size={16} color={colors.info} />
              <Text style={[styles.actionText, { color: colors.info }]}>View</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: `${colors.error}15` }]}
              onPress={() => handleExportPDF(result)}
            >
              <Ionicons name="document-outline" size={16} color={colors.error} />
              <Text style={[styles.actionText, { color: colors.error }]}>PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: `${colors.success}15` }]}
              onPress={handleExportExcel}
            >
              <Ionicons name="grid-outline" size={16} color={colors.success} />
              <Text style={[styles.actionText, { color: colors.success }]}>Excel</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      {filteredResults.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="clipboard" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No results found</Text>
        </View>
      )}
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
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusSm,
    gap: 4,
  },
  exportText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  card: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rankBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    color: '#FFFFFF',
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  nameSection: {
    flex: 1,
  },
  studentName: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  testName: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  scoreRow: {
    flexDirection: 'row',
    borderRadius: SIZES.radiusSm,
    padding: 14,
    marginBottom: 12,
  },
  scoreItem: {
    flex: 1,
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  scoreDivider: {
    width: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: SIZES.radiusSm,
    gap: 4,
  },
  actionText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyText: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
});

export default ResultsScreen;
