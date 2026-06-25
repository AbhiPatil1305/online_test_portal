import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import Button from '../components/Button';
import { testsService, attemptService } from '../services/api';

const TestsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [testsData, setTestsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedTest, setExpandedTest] = useState(null);
  const [expandedQuestions, setExpandedQuestions] = useState({}); // { testId: [questions] }
  const [loadingQuestions, setLoadingQuestions] = useState({});   // { testId: boolean }

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadTests();
    });
    return unsubscribe;
  }, [navigation]);

  const loadTests = async () => {
    setLoading(true);
    const res = await testsService.getAll();
    if (res.data) {
      setTestsData(res.data);
    }
    setLoading(false);
  };

  const handleDelete = async (test) => {
    // On web, use window.confirm for reliable async handling
    const confirmed = Platform.OS === 'web'
      ? window.confirm(`Are you sure you want to delete "${test.title}"?`)
      : await new Promise((resolve) => {
          Alert.alert(
            'Delete Test',
            `Are you sure you want to delete "${test.title}"?`,
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
            ],
            { cancelable: true, onDismiss: () => resolve(false) }
          );
        });

    if (!confirmed) return;

    console.log('Delete confirmed for test ID:', test.id);
    const { error } = await testsService.delete(test.id);
    if (error) {
      console.error('Delete test error:', error);
      Alert.alert('Delete Failed', error?.message || 'Unable to delete test.');
    } else {
      console.log('Test deleted successfully');
      loadTests();
    }
  };

  const toggleExpand = async (testId) => {
    if (expandedTest === testId) {
      setExpandedTest(null);
      return;
    }
    setExpandedTest(testId);

    if (!expandedQuestions[testId]) {
      setLoadingQuestions(prev => ({ ...prev, [testId]: true }));
      const { data } = await attemptService.getTestQuestions(testId);
      setExpandedQuestions(prev => ({ ...prev, [testId]: data || [] }));
      setLoadingQuestions(prev => ({ ...prev, [testId]: false }));
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active': return 'radio-button-on';
      case 'completed': return 'checkmark-circle';
      case 'upcoming': return 'time';
      case 'draft': return 'document';
      default: return 'ellipse';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return colors.success;
      case 'completed': return colors.secondary;
      case 'upcoming': return colors.info;
      case 'draft': return colors.textTertiary;
      default: return colors.textTertiary;
    }
  };

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background },
        Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' }
      ]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={true}
      bounces={true}
    >
      <ScreenHeader
        title="Tests"
        subtitle={`${testsData.length} tests available`}
        rightComponent={
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('CreateTest')}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        }
      />

      {/* Stats Overview */}
      <View style={styles.statsRow}>
        <View style={[styles.miniStat, { backgroundColor: `${colors.success}15`, borderColor: `${colors.success}30` }]}>
          <Text style={[styles.miniStatValue, { color: colors.success }]}>
            {testsData.filter(t => t.status === 'active').length}
          </Text>
          <Text style={[styles.miniStatLabel, { color: colors.success }]}>Active</Text>
        </View>
        <View style={[styles.miniStat, { backgroundColor: `${colors.secondary}15`, borderColor: `${colors.secondary}30` }]}>
          <Text style={[styles.miniStatValue, { color: colors.secondary }]}>
            {testsData.filter(t => t.status === 'completed').length}
          </Text>
          <Text style={[styles.miniStatLabel, { color: colors.secondary }]}>Completed</Text>
        </View>
        <View style={[styles.miniStat, { backgroundColor: `${colors.info}15`, borderColor: `${colors.info}30` }]}>
          <Text style={[styles.miniStatValue, { color: colors.info }]}>
            {testsData.filter(t => t.status === 'upcoming').length}
          </Text>
          <Text style={[styles.miniStatLabel, { color: colors.info }]}>Upcoming</Text>
        </View>
        <View style={[styles.miniStat, { backgroundColor: `${colors.textTertiary}15`, borderColor: `${colors.textTertiary}30` }]}>
          <Text style={[styles.miniStatValue, { color: colors.textTertiary }]}>
            {testsData.filter(t => t.status === 'draft').length}
          </Text>
          <Text style={[styles.miniStatLabel, { color: colors.textTertiary }]}>Draft</Text>
        </View>
      </View>

      {/* Test Cards */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
      ) : testsData.length === 0 ? (
        <View style={{ alignItems: 'center', marginVertical: 48 }}>
          <Ionicons name="document-text-outline" size={48} color={colors.textTertiary} />
          <Text style={{ color: colors.textSecondary, marginTop: 12, ...FONTS.medium }}>
            No tests found. Create a new test using the button above.
          </Text>
        </View>
      ) : (
        testsData.map((test) => (
          <View
            key={test.id}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {/* Card Header */}
            <TouchableOpacity
              style={styles.cardHeader}
              onPress={() => toggleExpand(test.id)}
              activeOpacity={0.7}
            >
              <View style={styles.cardTitleRow}>
                <Ionicons name={getStatusIcon(test.status)} size={18} color={getStatusColor(test.status)} />
                <Text style={[styles.testTitle, { color: colors.text }]} numberOfLines={1}>
                  {test.title}
                </Text>
              </View>
              <View style={styles.headerRight}>
                <Badge text={test.status} variant={test.status} />
                <Ionicons
                  name={expandedTest === test.id ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textTertiary}
                />
              </View>
            </TouchableOpacity>

            <Text style={[styles.testDescription, { color: colors.textSecondary }]} numberOfLines={2}>
              {test.description}
            </Text>

            {/* Test Meta */}
            <View style={[styles.metaGrid, { backgroundColor: colors.borderLight }]}>
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{test.date}</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{test.duration} min</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="help-circle-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{test.questionsCount} Qs</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="cash-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: test.isPaid ? colors.primary : colors.success, ...FONTS.bold }]}>
                  {test.isPaid ? `₹${test.price}` : 'Free'}
                </Text>
              </View>
            </View>

            {/* Primary Actions */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.primary}15` }]}
                onPress={() => navigation.navigate('CreateTest', { test })}
              >
                <Ionicons name="create-outline" size={16} color={colors.primary} />
                <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.secondary}15` }]}
                onPress={() => navigation.navigate('CreateTest', { test, focusQuestions: true })}
              >
                <Ionicons name="add-circle-outline" size={16} color={colors.secondary} />
                <Text style={[styles.actionText, { color: colors.secondary }]}>Add Qs</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.info}15` }]}
                onPress={() => navigation.navigate('TestLeaderboard', { testId: test.id, testTitle: test.title })}
              >
                <Ionicons name="bar-chart-outline" size={16} color={colors.info} />
                <Text style={[styles.actionText, { color: colors.info }]}>Results</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.error}15` }]}
                onPress={() => handleDelete(test)}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error} />
                <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>

            {/* Expanded Questions Section */}
            {expandedTest === test.id && (
              <View style={[styles.expandedSection, { borderTopColor: colors.border }]}>
                <View style={styles.expandedHeader}>
                  <View style={styles.expandedTitleRow}>
                    <Ionicons name="list" size={18} color={colors.primary} />
                    <Text style={[styles.expandedTitle, { color: colors.text }]}>
                      Questions ({test.questionsCount})
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.addQuestionsBtn, { backgroundColor: colors.primary }]}
                    onPress={() => navigation.navigate('CreateTest', { test, focusQuestions: true })}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <Text style={styles.addQuestionsBtnText}>Add Questions</Text>
                  </TouchableOpacity>
                </View>

                {/* Real questions preview */}
                {loadingQuestions[test.id] ? (
                  <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 20 }} />
                ) : !expandedQuestions[test.id] || expandedQuestions[test.id].length === 0 ? (
                  <Text style={{ color: colors.textSecondary, fontStyle: 'italic', marginVertical: 10, textAlign: 'center' }}>
                    No questions added to this test yet.
                  </Text>
                ) : (
                  expandedQuestions[test.id].slice(0, 3).map((q, idx) => (
                    <View
                      key={q.id || idx}
                      style={[styles.questionPreview, { backgroundColor: colors.borderLight, borderColor: colors.border }]}
                    >
                      <View style={[styles.qBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.qBadgeText}>Q{idx + 1}</Text>
                      </View>
                      <View style={styles.qContent}>
                        <Text style={[styles.qText, { color: colors.text }]} numberOfLines={2}>
                          {q.questionText}
                        </Text>
                        <View style={styles.qMeta}>
                          <View style={styles.qMetaItem}>
                            <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                            <Text style={[styles.qMetaText, { color: colors.textTertiary }]}>
                              Ans: {q.correctIndices && q.correctIndices.length > 0 
                                ? q.correctIndices.map(i => String.fromCharCode(65 + i)).join(', ')
                                : 'None'}
                            </Text>
                          </View>
                          <View style={styles.qMetaItem}>
                            <Ionicons name="star" size={12} color={colors.warning} />
                            <Text style={[styles.qMetaText, { color: colors.textTertiary }]}>
                              {q.marks || 4} marks
                            </Text>
                          </View>
                          <View style={styles.qMetaItem}>
                            <Ionicons name="bookmark-outline" size={12} color={colors.info} />
                            <Text style={[styles.qMetaText, { color: colors.textTertiary }]} numberOfLines={1}>
                              {q.topic || 'General'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  ))
                )}

                {test.questionsCount > 3 && (
                  <Text style={[styles.moreQuestionsText, { color: colors.textTertiary }]}>
                    + {test.questionsCount - 3} more questions
                  </Text>
                )}

                {/* Bottom action in expanded view */}
                <TouchableOpacity
                  style={[styles.viewAllQuestionsBtn, { borderColor: colors.primary }]}
                  onPress={() => navigation.navigate('CreateTest', { test, focusQuestions: true })}
                >
                  <Ionicons name="eye-outline" size={18} color={colors.primary} />
                  <Text style={[styles.viewAllQuestionsText, { color: colors.primary }]}>
                    View & Manage All Questions
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))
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
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: SIZES.radiusSm,
    gap: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  miniStat: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
  },
  miniStatValue: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
  },
  miniStatLabel: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
    marginTop: 2,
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
    marginBottom: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testTitle: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    flex: 1,
  },
  testDescription: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    lineHeight: 20,
    marginBottom: 12,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: SIZES.radiusSm,
    padding: 12,
    gap: 12,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: '40%',
  },
  metaText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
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
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
  },
  // Expanded section styles
  expandedSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  expandedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  expandedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandedTitle: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  addQuestionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    gap: 4,
  },
  addQuestionsBtnText: {
    color: '#FFFFFF',
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
  },
  questionPreview: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    marginBottom: 8,
    gap: 10,
    borderWidth: 1,
  },
  qBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  qBadgeText: {
    color: '#FFFFFF',
    fontSize: SIZES.xs,
    ...FONTS.bold,
  },
  qContent: {
    flex: 1,
  },
  qText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    lineHeight: 18,
    marginBottom: 6,
  },
  qMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  qMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  qMetaText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  moreQuestionsText: {
    textAlign: 'center',
    fontSize: SIZES.sm,
    ...FONTS.medium,
    paddingVertical: 8,
  },
  viewAllQuestionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 8,
    marginTop: 8,
  },
  viewAllQuestionsText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
});

export default TestsScreen;
