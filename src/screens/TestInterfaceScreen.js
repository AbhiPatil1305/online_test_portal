import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { attemptService, testsService, resultsService } from '../services/api';

const { width } = Dimensions.get('window');

const TestInterfaceScreen = ({ route, navigation }) => {
  const { testTitle, testId } = route.params || { testTitle: 'Sample Test', testId: 'sample' };
  const { theme } = useTheme();
  const colors = theme.colors;
  const { user } = useAuth();

  // Test state
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // Stores user selections: { questionId: [selectedIndices] }
  const [markedForReview, setMarkedForReview] = useState({}); // { questionId: boolean }
  const [timeLeft, setTimeLeft] = useState(300); // Default 5 minutes (300 seconds)
  const [totalDuration, setTotalDuration] = useState(300);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const timerRef = useRef(null);

  // Load test details, attempt info, and questions
  useEffect(() => {
    const initTest = async () => {
      if (!user?.id || !testId) return;

      try {
        // 1. Fetch test details (for duration, etc.)
        const { data: testData } = await testsService.getById(testId);
        const durationMins = testData?.duration || 5;
        const totalSecs = durationMins * 60;
        setTotalDuration(totalSecs);

        // 2. Fetch or start attempt
        let currentAttempt = null;
        const { data: existingAttempt } = await attemptService.getAttempt(user.id, testId);

        if (existingAttempt) {
          currentAttempt = existingAttempt;
          if (existingAttempt.status === 'evaluated') {
            Alert.alert('Already Attempted', 'You have already completed this test.');
            navigation.goBack();
            return;
          }
        } else {
          const { data: newAttempt, error: startErr } = await attemptService.startAttempt(user.id, testId);
          if (startErr) {
            Alert.alert('Error', 'Failed to start test attempt.');
            navigation.goBack();
            return;
          }
          currentAttempt = newAttempt;
        }

        setAttemptId(currentAttempt.id);

        // Calculate remaining time
        const elapsedSecs = Math.floor((new Date().getTime() - new Date(currentAttempt.started_at).getTime()) / 1000);
        const remaining = totalSecs - elapsedSecs;
        if (remaining <= 0) {
          Alert.alert('Time Expired', 'The duration for this test attempt has already expired.');
          navigation.goBack();
          return;
        }
        setTimeLeft(remaining);

        // 3. Fetch test questions
        const { data: qData, error: qErr } = await attemptService.getTestQuestions(testId);
        if (qErr) {
          Alert.alert('Error', 'Failed to load test questions.');
          navigation.goBack();
          return;
        }

        if (!qData || qData.length === 0) {
          Alert.alert('No Questions', 'This test does not contain any questions yet.');
          navigation.goBack();
          return;
        }

        setQuestions(qData);

        // 4. Fetch existing responses if resuming
        const { data: existingResponses } = await attemptService.getAttemptResponses(currentAttempt.id);
        if (existingResponses && existingResponses.length > 0) {
          const savedAnswers = {};
          const savedReview = {};
          existingResponses.forEach(res => {
            savedAnswers[res.question_id] = res.selected_indices || [];
            savedReview[res.question_id] = res.is_marked_review || false;
          });
          setAnswers(savedAnswers);
          setMarkedForReview(savedReview);
        }

      } catch (err) {
        console.error('Error initializing test attempt:', err);
        Alert.alert('Error', 'An unexpected error occurred.');
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    };

    initTest();
  }, [testId, user?.id]);

  // Countdown Timer Logic
  useEffect(() => {
    if (loading) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = async (optionIdx, isMulti) => {
    if (!attemptId || questions.length === 0) return;
    const qId = questions[currentIdx].id;
    const currentSelections = answers[qId] || [];

    let newSelections = [];
    if (isMulti) {
      if (currentSelections.includes(optionIdx)) {
        newSelections = currentSelections.filter((idx) => idx !== optionIdx);
      } else {
        newSelections = [...currentSelections, optionIdx].sort();
      }
    } else {
      newSelections = [optionIdx];
    }

    setAnswers({
      ...answers,
      [qId]: newSelections,
    });

    try {
      await attemptService.saveResponse(attemptId, qId, newSelections, markedForReview[qId] || false);
    } catch (err) {
      console.error('Error saving response:', err);
    }
  };

  const markReview = async () => {
    if (!attemptId || questions.length === 0) return;
    const qId = questions[currentIdx].id;
    const newReviewState = !markedForReview[qId];

    setMarkedForReview({
      ...markedForReview,
      [qId]: newReviewState,
    });

    try {
      await attemptService.saveResponse(attemptId, qId, answers[qId] || [], newReviewState);
    } catch (err) {
      console.error('Error saving review state:', err);
    }
  };

  const saveAndNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentIdx > 0) {
      setCurrentIdx((prev) => prev - 1);
    }
  };

  const getQuestionStatus = (idx) => {
    if (questions.length === 0) return 'unanswered';
    const qId = questions[idx].id;
    const hasAnswered = answers[qId] && answers[qId].length > 0;
    const isMarked = markedForReview[qId];

    if (isMarked) return 'marked';
    if (hasAnswered) return 'answered';
    return 'unanswered';
  };

  const handleAutoSubmit = () => {
    if (Platform.OS === 'web') {
      window.alert('The test time has expired. Your responses are being submitted automatically.');
      submitTestResponses(true);
    } else {
      Alert.alert(
        'Time Expired',
        'The test time has expired. Your responses are being submitted automatically.',
        [{ text: 'OK', onPress: () => submitTestResponses(true) }]
      );
    }
  };

  const confirmSubmit = () => {
    const totalQ = questions.length;
    const answeredCount = Object.keys(answers).filter((qId) => answers[qId]?.length > 0).length;

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Are you sure you want to submit? You have answered ${answeredCount} out of ${totalQ} questions.`);
      if (confirmed) {
        submitTestResponses(false);
      }
    } else {
      Alert.alert(
        'Submit Test',
        `Are you sure you want to submit? You have answered ${answeredCount} out of ${totalQ} questions.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: () => submitTestResponses(false) },
        ]
      );
    }
  };

  const submitTestResponses = async (isAuto = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsSubmitting(true);

    try {
      const timeTakenSecs = totalDuration - timeLeft;
      const { data, error } = await resultsService.submitAttempt(attemptId, answers, timeTakenSecs, isAuto);

      if (error) {
        Alert.alert('Submission Error', error || 'Failed to submit test. Please try again.');
        setIsSubmitting(false);
      } else {
        setIsSubmitting(false);
        navigation.replace('TestSubmitSuccess', {
          testTitle,
          testId,
          attemptedCount: Object.keys(answers).filter((qId) => answers[qId]?.length > 0).length,
          totalCount: questions.length,
          score: data?.score ?? 0,
          totalMarks: data?.total_marks ?? 0,
          percentage: data?.percentage ?? 0,
          resultStatus: data?.result_status || 'unknown',
        });
      }
    } catch (err) {
      console.error('Error submitting test attempt:', err);
      Alert.alert('Error', 'An unexpected error occurred during submission.');
      setIsSubmitting(false);
    }
  };

  if (loading || isSubmitting) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, fontSize: SIZES.md, ...FONTS.medium, color: colors.textSecondary }}>
          {isSubmitting ? 'Submitting your responses...' : 'Loading test questions...'}
        </Text>
      </View>
    );
  }

  const currentQ = questions[currentIdx];
  const qStatus = getQuestionStatus(currentIdx);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Test Sticky Header */}
      <View style={[styles.testHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.testTitleText, { color: colors.text }]} numberOfLines={1}>
            {testTitle}
          </Text>
          <View style={[styles.timerContainer, { backgroundColor: timeLeft < 60 ? `${colors.error}15` : colors.border }]}>
            <Ionicons name="time" size={18} color={timeLeft < 60 ? colors.error : colors.primary} />
            <Text style={[styles.timerText, { color: timeLeft < 60 ? colors.error : colors.text }]}>
              {formatTime(timeLeft)}
            </Text>
          </View>
        </View>

        <View style={styles.headerInfoBar}>
          <Text style={[styles.qCounter, { color: colors.textSecondary }]}>
            Question <Text style={{ color: colors.primary, ...FONTS.bold }}>{currentIdx + 1}</Text> of {questions.length}
          </Text>
          <Badge value={`${currentQ?.marks || 0} Marks`} variant="info" />
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.success }]}
            onPress={confirmSubmit}
          >
            <Text style={styles.submitBtnText}>Submit</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'web' && { height: 'calc(100vh - 128px)', flexGrow: 0, flexBasis: 'auto' },
        ]}
        showsVerticalScrollIndicator={true}
      >
        {/* Question Area */}
        <View style={[styles.questionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.topicRow}>
            <Ionicons name="book-outline" size={16} color={colors.primary} />
            <Text style={[styles.topicText, { color: colors.textSecondary }]}>{currentQ?.topic || 'General'}</Text>
            {currentQ?.type === 'MA' && (
              <Badge value="Multiple Answers" variant="warning" />
            )}
          </View>

          <Text style={[styles.questionText, { color: colors.text }]}>
            {currentQ?.questionText}
          </Text>

          {/* Options List */}
          <View style={styles.optionsList}>
            {(currentQ?.options || []).map((option, idx) => {
              const alphabet = String.fromCharCode(65 + idx);
              const isSelected = (answers[currentQ?.id] || []).includes(idx);

              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.optionRow,
                    {
                      backgroundColor: isSelected ? `${colors.primary}12` : colors.surfaceElevated,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleSelectOption(idx, currentQ?.type === 'MA')}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.optionSelector,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.border,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.optionAlphabet, { color: isSelected ? '#FFFFFF' : colors.textSecondary }]}>
                      {alphabet}
                    </Text>
                  </View>
                  <Text style={[styles.optionText, { color: colors.text }]}>{option}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.controlRow}>
          <Button
            title="Previous"
            variant="outline"
            onPress={prevQuestion}
            disabled={currentIdx === 0}
            style={{ flex: 1 }}
          />

          <TouchableOpacity
            style={[
              styles.reviewBtn,
              {
                borderColor: colors.border,
                backgroundColor: markedForReview[currentQ?.id] ? `${colors.warning}15` : colors.surfaceElevated,
              },
            ]}
            onPress={markReview}
          >
            <Ionicons
              name={markedForReview[currentQ?.id] ? 'star' : 'star-outline'}
              size={18}
              color={colors.warning}
            />
            <Text style={[styles.reviewBtnText, { color: colors.text }]}>
              {markedForReview[currentQ?.id] ? 'Marked' : 'Review Later'}
            </Text>
          </TouchableOpacity>

          <Button
            title="Save & Next"
            variant="primary"
            onPress={saveAndNext}
            disabled={currentIdx === questions.length - 1}
            style={{ flex: 1.5 }}
          />
        </View>

        {/* Question Palette Section */}
        <View style={[styles.paletteContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.paletteTitle, { color: colors.text }]}>Question Palette</Text>

          <View style={styles.paletteGrid}>
            {questions.map((_, idx) => {
              const status = getQuestionStatus(idx);
              const isCurrent = idx === currentIdx;

              let bg = colors.border;
              let txtColor = colors.textSecondary;

              if (status === 'answered') {
                bg = colors.success;
                txtColor = '#FFFFFF';
              } else if (status === 'marked') {
                bg = colors.warning;
                txtColor = '#FFFFFF';
              }

              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.paletteChip,
                    { backgroundColor: bg },
                    isCurrent && { borderWidth: 2, borderColor: colors.primary },
                  ]}
                  onPress={() => setCurrentIdx(idx)}
                >
                  <Text style={[styles.paletteChipText, { color: txtColor }]}>
                    {idx + 1}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Palette Legends */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendIndicator, { backgroundColor: colors.border }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Unanswered</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendIndicator, { backgroundColor: colors.success }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Answered</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendIndicator, { backgroundColor: colors.warning }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Review Later</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  testHeader: {
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  testTitleText: {
    fontSize: SIZES.base,
    ...FONTS.bold,
    flex: 1,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 6,
  },
  timerText: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  headerInfoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  qCounter: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  submitBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: SIZES.xs,
    ...FONTS.bold,
  },
  contentContainer: {
    padding: SIZES.padding,
    paddingBottom: 48,
    flexGrow: 1,
  },
  questionCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  topicText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginRight: 8,
  },
  questionText: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    lineHeight: 24,
    marginBottom: 20,
  },
  optionsList: {
    gap: 12,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    gap: 12,
  },
  optionSelector: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionAlphabet: {
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  optionText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    flex: 1,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    gap: 6,
  },
  reviewBtnText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  paletteContainer: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 20,
  },
  paletteTitle: {
    fontSize: SIZES.md,
    ...FONTS.bold,
    marginBottom: 16,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  paletteChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paletteChipText: {
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 16,
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendIndicator: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: SIZES.xs,
    ...FONTS.medium,
  },
});

export default TestInterfaceScreen;
