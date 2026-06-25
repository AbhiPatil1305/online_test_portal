import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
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
import Button from '../components/Button';
import { resultsService } from '../services/api';

const StudentResultsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  const [loading, setLoading] = useState(true);
  const [resultsList, setResultsList] = useState([]);
  const [selectedResult, setSelectedResult] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  const loadResults = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await resultsService.getByStudentId(user.id);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load results.');
      } else {
        // Map raw database result attempts into a UI-compatible format
        const mapped = (data || []).map(r => ({
          id:          r.id,
          testId:      r.test_id,
          testName:    r.test?.title || 'Unknown Test',
          date:        new Date(r.submitted_at).toLocaleDateString('en-IN'),
          score:       r.score,
          totalMarks:  r.total_marks,
          percentage:  r.percentage,
          rank:        r.rank || '-',
          timeTaken:   r.time_taken_secs ? `${Math.floor(r.time_taken_secs / 60)} min` : '—',
          status:      r.result_status || 'failed',
        }));
        setResultsList(mapped);
      }
    } catch (err) {
      console.error('Error fetching student results:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [user?.id]);

  const handleOpenDetails = async (result) => {
    setModalLoading(true);
    setShowDetailModal(true);
    setSelectedResult(null);

    try {
      const { data, error } = await resultsService.getAttemptDetails(result.id);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to fetch attempt details.');
        setShowDetailModal(false);
      } else {
        setSelectedResult(data);
      }
    } catch (err) {
      console.error('Error fetching attempt details:', err);
      setShowDetailModal(false);
    } finally {
      setModalLoading(false);
    }
  };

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
          title="My Results"
          subtitle="Detailed breakdown of your performance in completed tests."
        />

        {resultsList.map((result) => (
          <View
            key={result.id}
            style={[styles.resultCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.testName, { color: colors.text }]}>{result.testName}</Text>
                <Text style={[styles.testDate, { color: colors.textSecondary }]}>{result.date}</Text>
              </View>
              <Badge value={result.status.toUpperCase()} variant={result.status === 'passed' ? 'success' : 'danger'} />
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {result.score} / {result.totalMarks}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Score</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.primary }]}>{result.percentage}%</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Percentage</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.warning }]}>#{result.rank}</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Rank</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.text }]}>{result.timeTaken}</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Time Taken</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                title="Details"
                variant="outline"
                onPress={() => handleOpenDetails(result)}
                style={{ flex: 1 }}
                icon={<Ionicons name="eye-outline" size={16} color={colors.primary} />}
              />
              <Button
                title="Leaderboard"
                variant="outline"
                onPress={() => navigation.navigate("Today's Test", { screen: 'TestLeaderboard', params: { testId: result.testId, testTitle: result.testName } })}
                style={{ flex: 1 }}
                icon={<Ionicons name="trophy-outline" size={16} color={colors.primary} />}
              />
            </View>
          </View>
        ))}

        {resultsList.length === 0 && (
          <View style={{ flex: 1, paddingVertical: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="document-text-outline" size={48} color={colors.textTertiary} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: SIZES.md, ...FONTS.medium, color: colors.textSecondary }}>No test results available yet</Text>
          </View>
        )}
      </ScrollView>

      {/* Details Modal */}
      <Modal
        visible={showDetailModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {modalLoading ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : selectedResult ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={1}>
                    {selectedResult.testName}
                  </Text>
                  <TouchableOpacity onPress={() => setShowDetailModal(false)} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.detailsScroll} showsVerticalScrollIndicator={true}>
                  {selectedResult.details.map((q) => (
                    <View
                      key={q.qNum}
                      style={[styles.questionDetailCard, { backgroundColor: colors.borderLight, borderColor: colors.border }]}
                    >
                      <View style={styles.qHeaderRow}>
                        <Text style={[styles.qNumText, { color: colors.text }]}>Question {q.qNum}</Text>
                        <Badge
                          value={q.status.toUpperCase()}
                          variant={q.status === 'correct' ? 'success' : 'danger'}
                        />
                      </View>

                      <Text style={[styles.qText, { color: colors.text }]}>{q.text}</Text>

                      <View style={styles.answersRow}>
                        <View style={styles.answerBlock}>
                          <Text style={[styles.answerLabel, { color: colors.textSecondary }]}>Your Answer</Text>
                          <Text
                            style={[
                              styles.answerValue,
                              { color: q.status === 'correct' ? colors.success : colors.error },
                            ]}
                          >
                            {q.selected}
                          </Text>
                        </View>
                        <View style={styles.answerBlock}>
                          <Text style={[styles.answerLabel, { color: colors.textSecondary }]}>Correct Answer</Text>
                          <Text style={[styles.answerValue, { color: colors.success }]}>
                            {q.correct}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.marksRow, { borderTopColor: colors.border }]}>
                        <Text style={[styles.marksText, { color: colors.textSecondary }]}>
                          Marks Awarded:{' '}
                          <Text style={{ ...FONTS.bold, color: q.marks >= 0 ? colors.success : colors.error }}>
                            {q.marks}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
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
  resultCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  testName: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  testDate: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  statValue: {
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
  statLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 4,
  },
  viewDetailBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '85%',
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
    flex: 1,
    marginRight: 12,
  },
  closeBtn: {
    padding: 4,
  },
  detailsScroll: {
    flex: 1,
  },
  questionDetailCard: {
    borderRadius: SIZES.radius,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  qHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  qNumText: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  qText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    lineHeight: 20,
    marginBottom: 14,
  },
  answersRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 14,
  },
  answerBlock: {
    flex: 1,
  },
  answerLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginBottom: 4,
  },
  answerValue: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  marksRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    alignItems: 'flex-start',
  },
  marksText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
});

export default StudentResultsScreen;
