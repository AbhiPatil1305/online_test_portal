import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import { questionBankService, testsService, attemptService } from '../services/api';
import { supabase } from '../services/supabase';

const emptyQuestion = {
  questionText: '',
  topicSolved: 'Physics',
  customTopic: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: 'A',
  marks: '1',
  negativeMarks: '0',
};

const CreateTestScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const editTest = route?.params?.test;
  const focusQuestions = route?.params?.focusQuestions;
  const scrollRef = useRef(null);
  const questionsSectionRef = useRef(null);

  const [testInfo, setTestInfo] = useState({
    title: editTest?.title || '',
    description: editTest?.description || '',
    instructions: Array.isArray(editTest?.instructions) 
      ? editTest.instructions.join('\n') 
      : (editTest?.instructions || ''),
    duration: (editTest?.duration ?? '').toString(),
    passingMarks: (editTest?.passing_marks ?? editTest?.passingMarks ?? '').toString(),
    startTime: editTest?.start_time || editTest?.startTime || '',
    endTime: editTest?.end_time || editTest?.endTime || '',
    isPaid: editTest?.is_paid || editTest?.isPaid || false,
    price: (editTest?.price ?? '').toString(),
    paymentQrUrl: editTest?.payment_qr_url || editTest?.paymentQrUrl || '',
    status: editTest?.status || 'active',
    subject: editTest?.subject || 'General',
    totalMarks: (editTest?.total_marks ?? editTest?.totalMarks ?? '100').toString(),
    negativeMarking: (editTest?.negative_marking ?? editTest?.negativeMarking ?? '0').toString(),
  });

  const [questions, setQuestions] = useState([{ ...emptyQuestion }]);
  const [questionsYPosition, setQuestionsYPosition] = useState(0);
  const [loadingExistingQuestions, setLoadingExistingQuestions] = useState(false);

  // Load existing questions from DB when editing a test
  useEffect(() => {
    if (editTest?.id) {
      loadExistingQuestions();
    }
  }, [editTest?.id]);

  const loadExistingQuestions = async () => {
    setLoadingExistingQuestions(true);
    try {
      const { data } = await attemptService.getTestQuestions(editTest.id);
      if (data && data.length > 0) {
        const mapped = data.map(q => {
          const loadedTopic = q.topic || '';
          const isStandard = ['Physics', 'Chemistry', 'Mathematics', 'Biology'].includes(loadedTopic);
          return {
            dbQuestionId: q.id,  // keep DB id for updates
            questionText: q.questionText || '',
            topicSolved: isStandard ? loadedTopic : (loadedTopic ? 'Other' : 'Physics'),
            customTopic: isStandard ? '' : loadedTopic,
            optionA: q.options?.[0] || '',
            optionB: q.options?.[1] || '',
            optionC: q.options?.[2] || '',
            optionD: q.options?.[3] || '',
            correctAnswer: q.correctIndices?.length > 0 
              ? String.fromCharCode(65 + q.correctIndices[0]) 
              : 'A',
            marks: (q.marks || 4).toString(),
            negativeMarks: '0',
          };
        });
        setQuestions(mapped);
      }
    } catch (err) {
      console.error('Error loading existing questions:', err);
    }
    setLoadingExistingQuestions(false);
  };

  // Auto-scroll to questions section when focusQuestions is true
  useEffect(() => {
    if (focusQuestions && questionsYPosition > 0 && scrollRef.current) {
      setTimeout(() => {
        scrollRef.current.scrollTo({ y: questionsYPosition, animated: true });
      }, 400);
    }
  }, [focusQuestions, questionsYPosition]);

  // Question Bank Selector State
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [loadingBank, setLoadingBank] = useState(false);
  const [selectedBankIds, setSelectedBankIds] = useState(new Set());
  const [bankSubjectFilter, setBankSubjectFilter] = useState('All');
  const [bankSearch, setBankSearch] = useState('');

  // Fetch from bank when modal is open or filters change
  useEffect(() => {
    if (isBankModalOpen) {
      loadBankQuestions();
    }
  }, [isBankModalOpen, bankSubjectFilter]);

  const loadBankQuestions = async () => {
    setLoadingBank(true);
    const sub = bankSubjectFilter === 'All' ? null : bankSubjectFilter;
    const res = await questionBankService.getQuestions(sub, null);
    if (res.data) {
      setBankQuestions(res.data);
    }
    setLoadingBank(false);
  };

  const toggleBankSelection = (id) => {
    setSelectedBankIds(prev => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  const addSelectedFromBank = () => {
    const selectedItems = bankQuestions.filter(q => selectedBankIds.has(q.id));
    if (selectedItems.length === 0) {
      Alert.alert('Selection Empty', 'Please check at least one question to add.');
      return;
    }

    const mappedQuestions = selectedItems.map(q => ({
      dbQuestionId: q.id, // preserve existing DB ID to avoid duplicate inserts
      questionText: q.question_text,
      topicSolved: q.lesson,
      optionA: q.options[0] || '',
      optionB: q.options[1] || '',
      optionC: q.options[2] || '',
      optionD: q.options[3] || '',
      correctAnswer: String.fromCharCode(65 + (q.correct_indices[0] || 0)), // 0 -> A, 1 -> B, etc
      marks: (q.marks || 4).toString(),
      negativeMarks: '0',
    }));

    setQuestions(prev => {
      // If the first question is empty, replace it. Otherwise, append.
      const hasOnlyEmpty = prev.length === 1 && !prev[0].questionText.trim() && !prev[0].topicSolved.trim();
      return hasOnlyEmpty ? mappedQuestions : [...prev, ...mappedQuestions];
    });

    setIsBankModalOpen(false);
    setSelectedBankIds(new Set());
    Alert.alert('Success', `${selectedItems.length} question(s) imported from the Question Bank.`);
  };

  const updateTestInfo = (key, value) => {
    setTestInfo(prev => ({ ...prev, [key]: value }));
  };

  const updateQuestion = (index, key, value) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [key]: value };
      return updated;
    });
  };

  const addQuestion = () => {
    setQuestions(prev => [...prev, { ...emptyQuestion }]);
    // Scroll to bottom after adding
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 300);
  };

  const duplicateQuestion = (index) => {
    setQuestions(prev => {
      // Copy the question but clear dbQuestionId so it's treated as NEW
      // This prevents inserting a duplicate row in question_bank
      const newQ = { ...prev[index], dbQuestionId: undefined };
      const updated = [...prev];
      updated.splice(index + 1, 0, newQ);
      return updated;
    });
  };

  const removeQuestion = async (index) => {
    // Only block removal of last question for NEW tests (not editing)
    if (questions.length === 1 && !editTest?.id) {
      Alert.alert('Cannot Remove', 'At least one question is required.');
      return;
    }

    // On web, use window.confirm for reliable async handling
    let confirmed;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(`Remove Question ${index + 1}?`);
    } else {
      confirmed = await new Promise((resolve) => {
        Alert.alert(
          'Remove Question',
          `Remove Question ${index + 1}?`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Remove', style: 'destructive', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) }
        );
      });
    }

    if (!confirmed) return;

    const question = questions[index];
    console.log('removeQuestion called - index:', index, 'dbQuestionId:', question.dbQuestionId, 'editTest.id:', editTest?.id);

    // If this question exists in DB and we're editing a test, delete the test_questions link
    if (question.dbQuestionId && editTest?.id) {
      try {
        console.log('Deleting test_questions row: test_id=', editTest.id, 'question_id=', question.dbQuestionId);
        const { error } = await supabase
          .from('test_questions')
          .delete()
          .eq('test_id', editTest.id)
          .eq('question_id', question.dbQuestionId);
        if (error) {
          console.error('Error unlinking question:', error);
          Alert.alert('Delete Failed', error?.message || 'Unable to remove question.');
          return;
        }
        console.log('Question unlinked from test successfully');
      } catch (err) {
        console.error('Unexpected error:', err);
        Alert.alert('Delete Failed', err.message);
        return;
      }
    }

    // Update local state - if last question removed, add an empty one
    if (questions.length === 1) {
      setQuestions([{ ...emptyQuestion }]);
    } else {
      setQuestions(prev => prev.filter((_, i) => i !== index));
    }
    console.log('Question removed from UI');
  };

  const handleSave = async () => {
    if (!testInfo.title.trim()) {
      Alert.alert('Validation Error', 'Test title is required.');
      return;
    }

    const filledQuestions = questions.filter(q => q.questionText.trim());
    if (filledQuestions.length === 0) {
      Alert.alert('Validation Error', 'At least one question must have text.');
      return;
    }

    const testPayload = {
      title: testInfo.title.trim(),
      description: testInfo.description.trim(),
      instructions: testInfo.instructions.trim(),
      subject: testInfo.subject || 'General',
      duration: parseInt(testInfo.duration) || 60,
      totalMarks: parseInt(testInfo.totalMarks) || 100,
      passingMarks: parseInt(testInfo.passingMarks) || 40,
      negativeMarking: parseFloat(testInfo.negativeMarking) || 0,
      startTime: testInfo.startTime.trim() || new Date().toISOString(),
      endTime: testInfo.endTime.trim() || new Date(Date.now() + 86400000).toISOString(),
      isPaid: testInfo.isPaid,
      price: testInfo.isPaid ? (parseFloat(testInfo.price) || 0) : 0,
      paymentQrUrl: testInfo.isPaid 
        ? (testInfo.paymentQrUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=teacher@upi%26pn=Teacher%26am=${testInfo.price || 100}%26cu=INR`) 
        : null,
      questionsCount: filledQuestions.length,
      date: editTest?.date || new Date().toISOString().split('T')[0],
      status: testInfo.status,
      // Map questions — use dbQuestionId for existing DB questions
      // Copied questions have no dbQuestionId so they get a temp id and are inserted as new
      questions: filledQuestions.map((q, qidx) => {
        const finalSubject = q.topicSolved === 'Other' ? (q.customTopic || '').trim() : q.topicSolved;
        return {
          id: q.dbQuestionId || `q_${qidx}_${Date.now()}`,
          question_text: q.questionText.trim(),
          options: [q.optionA.trim(), q.optionB.trim(), q.optionC.trim(), q.optionD.trim()],
          correct_indices: [q.correctAnswer.charCodeAt(0) - 65], // A->0, B->1, etc
          solution_text: `Topic: ${finalSubject}. Solution details here.`,
          marks: parseInt(q.marks) || 4,
          subject: finalSubject,
          lesson: finalSubject,
        };
      })
    };

    console.log('Saving test...', editTest?.id ? 'UPDATE' : 'CREATE');

    let res;
    if (editTest?.id) {
      res = await testsService.update(editTest.id, testPayload);
    } else {
      res = await testsService.create(testPayload);
    }

    if (res.error) {
      console.error('Save error:', res.error);
      Alert.alert('Save Error', typeof res.error === 'string' ? res.error : res.error?.message || 'Failed to save.');
      return;
    }

    console.log('Test saved successfully');

    // On web, Alert.alert callbacks don't work reliably — navigate immediately
    if (Platform.OS === 'web') {
      window.alert(`Test "${testInfo.title}" has been ${editTest ? 'updated' : 'created'} successfully with ${filledQuestions.length} questions.`);
      navigation.navigate('Tests');
    } else {
      Alert.alert(
        'Success',
        `Test "${testInfo.title}" has been ${editTest ? 'updated' : 'created'} successfully with ${filledQuestions.length} questions.`,
        [{ text: 'OK', onPress: () => navigation.navigate('Tests') }]
      );
    }
  };

  const renderInput = (label, value, onChangeText, placeholder, multiline = false, keyboardType = 'default') => (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          {
            backgroundColor: colors.surfaceElevated,
            color: colors.text,
            borderColor: colors.border,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        multiline={multiline}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
    </View>
  );

  const getScreenTitle = () => {
    if (focusQuestions && editTest) return 'Manage Questions';
    if (editTest) return 'Edit Test';
    return 'Create Test';
  };

  const getScreenSubtitle = () => {
    if (focusQuestions && editTest) return `Adding questions to: ${editTest.title}`;
    if (editTest) return `Editing: ${editTest.title}`;
    return 'Add a new test with questions';
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={scrollRef}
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
          title={getScreenTitle()}
          subtitle={getScreenSubtitle()}
        />

        {/* Test Information Section */}
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text" size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Test Information</Text>
            {focusQuestions && (
              <View style={[styles.filledBadge, { backgroundColor: `${colors.success}15` }]}>
                <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                <Text style={[styles.filledBadgeText, { color: colors.success }]}>Filled</Text>
              </View>
            )}
          </View>

          {renderInput('Test Title *', testInfo.title, (v) => updateTestInfo('title', v), 'Enter test title')}
          {renderInput('Description', testInfo.description, (v) => updateTestInfo('description', v), 'Enter test description', true)}
          {renderInput('Instructions', testInfo.instructions, (v) => updateTestInfo('instructions', v), 'Enter test instructions', true)}

          <View style={styles.row}>
            <View style={styles.halfField}>
              {renderInput('Duration (min)', testInfo.duration, (v) => updateTestInfo('duration', v), '60', false, 'numeric')}
            </View>
            <View style={styles.halfField}>
              {renderInput('Passing Marks', testInfo.passingMarks, (v) => updateTestInfo('passingMarks', v), '40', false, 'numeric')}
            </View>
          </View>

          {renderInput('Start Time', testInfo.startTime, (v) => updateTestInfo('startTime', v), 'YYYY-MM-DDTHH:MM:SS')}
          {renderInput('End Time', testInfo.endTime, (v) => updateTestInfo('endTime', v), 'YYYY-MM-DDTHH:MM:SS')}

          {/* Payment Settings */}
          <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }}>
            <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 8 }]}>Access Type</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
              <TouchableOpacity
                style={[
                  styles.optionChip,
                  {
                    backgroundColor: !testInfo.isPaid ? colors.primary : colors.surfaceElevated,
                    borderColor: !testInfo.isPaid ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => updateTestInfo('isPaid', false)}
              >
                <Text style={{ color: !testInfo.isPaid ? '#FFFFFF' : colors.textSecondary, ...FONTS.bold }}>
                  Free Access
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionChip,
                  {
                    backgroundColor: testInfo.isPaid ? colors.primary : colors.surfaceElevated,
                    borderColor: testInfo.isPaid ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => updateTestInfo('isPaid', true)}
              >
                <Text style={{ color: testInfo.isPaid ? '#FFFFFF' : colors.textSecondary, ...FONTS.bold }}>
                  Paid (UPI Scan Required)
                </Text>
              </TouchableOpacity>
            </View>

            {testInfo.isPaid && (
              <View>
                {renderInput('Test Price (INR) *', testInfo.price, (v) => updateTestInfo('price', v), 'Enter amount e.g. 150', false, 'numeric')}
                {renderInput('Custom UPI Payment Address (Optional)', testInfo.paymentQrUrl, (v) => updateTestInfo('paymentQrUrl', v), 'e.g. teacher@upi')}
                <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: -8, marginBottom: 12 }}>
                  Leave empty to generate a QR code for 'teacher@upi' automatically.
                </Text>
              </View>
            )}
          </View>

          {/* Test Status Settings */}
          <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: -8, borderTopWidth: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 }]}>
            <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 8 }]}>Test Status</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
              {['draft', 'active', 'upcoming', 'completed'].map((statusOption) => (
                <TouchableOpacity
                  key={statusOption}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor: testInfo.status === statusOption ? colors.primary : colors.surfaceElevated,
                      borderColor: testInfo.status === statusOption ? colors.primary : colors.border,
                      flex: 1,
                      alignItems: 'center',
                    },
                  ]}
                  onPress={() => updateTestInfo('status', statusOption)}
                >
                  <Text style={{ color: testInfo.status === statusOption ? '#FFFFFF' : colors.textSecondary, ...FONTS.bold, textTransform: 'capitalize', fontSize: 12 }}>
                    {statusOption}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Questions Section */}
        <View
          style={[styles.section, styles.questionsSection, {
            backgroundColor: colors.surface,
            borderColor: focusQuestions ? colors.primary : colors.border,
            borderWidth: focusQuestions ? 2 : 1,
          }]}
          onLayout={(event) => {
            setQuestionsYPosition(event.nativeEvent.layout.y);
          }}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="help-circle" size={20} color={colors.secondary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Questions ({questions.length})
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[styles.quickAddBtn, { backgroundColor: colors.primary }]}
                onPress={addQuestion}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.quickAddBtnText}>Add Manual</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickAddBtn, { backgroundColor: colors.secondary }]}
                onPress={() => setIsBankModalOpen(true)}
              >
                <Ionicons name="search" size={14} color="#FFFFFF" />
                <Text style={styles.quickAddBtnText}>From Bank</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Loading indicator when fetching existing questions */}
          {loadingExistingQuestions && (
            <View style={{ paddingVertical: 20, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={{ color: colors.textSecondary, marginTop: 8, fontSize: SIZES.sm, ...FONTS.medium }}>
                Loading existing questions...
              </Text>
            </View>
          )}

          {/* Question summary bar */}
          <View style={[styles.questionsSummary, { backgroundColor: colors.borderLight }]}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{questions.length}</Text>
              <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>Total</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {questions.filter(q => q.questionText.trim()).length}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>Filled</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: colors.warning }]}>
                {questions.reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0)}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>Total Marks</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: colors.error }]}>
                -{questions.reduce((sum, q) => sum + (parseFloat(q.negativeMarks) || 0), 0)}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>Neg. Marks</Text>
            </View>
          </View>

          {questions.map((q, index) => (
            <View
              key={index}
              style={[styles.questionCard, { backgroundColor: colors.borderLight, borderColor: colors.border }]}
            >
              <View style={styles.questionHeader}>
                <View style={[styles.questionBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.questionBadgeText}>Q{index + 1}</Text>
                </View>
                <Text style={[styles.questionLabel, { color: colors.text }]}>
                  Question {index + 1}
                </Text>
                <TouchableOpacity
                  onPress={() => duplicateQuestion(index)}
                  style={[styles.headerActionBtn, { backgroundColor: `${colors.info}15` }]}
                >
                  <Ionicons name="copy-outline" size={16} color={colors.info} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeQuestion(index)}
                  style={[styles.headerActionBtn, { backgroundColor: `${colors.error}15` }]}
                >
                  <Ionicons name="close" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>

              {renderInput('Question Text *', q.questionText, (v) => updateQuestion(index, 'questionText', v), 'Enter question', true)}
              
              {/* Subject Picker */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Subject *</Text>
                <View style={styles.optionRow}>
                  {['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Other'].map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      style={[
                        styles.optionChip,
                        {
                          backgroundColor: q.topicSolved === sub ? colors.primary : colors.surfaceElevated,
                          borderColor: q.topicSolved === sub ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => updateQuestion(index, 'topicSolved', sub)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          { color: q.topicSolved === sub ? '#FFFFFF' : colors.textSecondary },
                        ]}
                      >
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {q.topicSolved === 'Other' && (
                renderInput('Custom Subject *', q.customTopic, (v) => updateQuestion(index, 'customTopic', v), 'e.g. History')
              )}

              {renderInput('Option A', q.optionA, (v) => updateQuestion(index, 'optionA', v), 'Option A')}
              {renderInput('Option B', q.optionB, (v) => updateQuestion(index, 'optionB', v), 'Option B')}
              {renderInput('Option C', q.optionC, (v) => updateQuestion(index, 'optionC', v), 'Option C')}
              {renderInput('Option D', q.optionD, (v) => updateQuestion(index, 'optionD', v), 'Option D')}

              {/* Correct Answer Picker */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Correct Answer</Text>
                <View style={styles.optionRow}>
                  {['A', 'B', 'C', 'D'].map((opt) => (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.optionChip,
                        {
                          backgroundColor: q.correctAnswer === opt ? colors.primary : colors.surfaceElevated,
                          borderColor: q.correctAnswer === opt ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => updateQuestion(index, 'correctAnswer', opt)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          { color: q.correctAnswer === opt ? '#FFFFFF' : colors.textSecondary },
                        ]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.halfField}>
                  {renderInput('Marks', q.marks, (v) => updateQuestion(index, 'marks', v), '1', false, 'numeric')}
                </View>
                <View style={styles.halfField}>
                  {renderInput('Negative Marks', q.negativeMarks, (v) => updateQuestion(index, 'negativeMarks', v), '0', false, 'numeric')}
                </View>
              </View>
            </View>
          ))}

          {/* Add Question Button */}
          <TouchableOpacity
            style={[styles.addQuestionBtn, { borderColor: colors.primary }]}
            onPress={addQuestion}
          >
            <Ionicons name="add-circle" size={22} color={colors.primary} />
            <Text style={[styles.addQuestionText, { color: colors.primary }]}>Add Another Question</Text>
          </TouchableOpacity>
        </View>

        {/* Save Button */}
        <View style={styles.saveRow}>
          <Button
            title="Cancel"
            variant="outline"
            onPress={() => navigation.navigate('Tests')}
            style={{ flex: 1 }}
          />
          <Button
            title={editTest ? 'Save Changes' : 'Create Test'}
            variant="primary"
            onPress={handleSave}
            style={{ flex: 2 }}
            icon={<Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />}
          />
        </View>
      </ScrollView>

      {/* ======================================= */}
      {/* 🏛️ CHOOSE FROM QUESTION BANK MODAL       */}
      {/* ======================================= */}
      <Modal visible={isBankModalOpen} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add from Question Bank</Text>
              <TouchableOpacity onPress={() => setIsBankModalOpen(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Subject filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', maxHeight: 40, marginBottom: 12 }}>
              {['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology'].map(sub => (
                <TouchableOpacity
                  key={sub}
                  style={[
                    styles.toggleBtn,
                    { marginRight: 8, paddingVertical: 6, paddingHorizontal: 12, height: 32 },
                    bankSubjectFilter === sub ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 }
                  ]}
                  onPress={() => setBankSubjectFilter(sub)}
                >
                  <Text style={{ color: bankSubjectFilter === sub ? '#FFFFFF' : colors.textSecondary, ...FONTS.medium, fontSize: 12 }}>
                    {sub}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {loadingBank ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 32 }} />
            ) : bankQuestions.length === 0 ? (
              <Text style={{ textAlign: 'center', marginVertical: 32, color: colors.textSecondary }}>
                No questions found in the bank.
              </Text>
            ) : (
              <ScrollView style={{ flex: 1, marginVertical: 8 }}>
                {bankQuestions.map((q) => {
                  const isSelected = selectedBankIds.has(q.id);
                  return (
                    <TouchableOpacity
                      key={q.id}
                      style={[
                        styles.bankQCard,
                        { borderColor: isSelected ? colors.primary : colors.border, backgroundColor: isSelected ? `${colors.primary}08` : colors.surfaceElevated }
                      ]}
                      onPress={() => toggleBankSelection(q.id)}
                    >
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={isSelected ? colors.primary : colors.textSecondary}
                        style={{ marginRight: 10 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, color: colors.text, ...FONTS.medium }} numberOfLines={3}>
                          {q.question_text}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 4 }}>
                          {q.subject} • {q.lesson}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setIsBankModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={`Add Selected (${selectedBankIds.size})`}
                variant="primary"
                onPress={addSelectedFromBank}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
  section: {
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  questionsSection: {
    // additional styling for questions section focus
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  filledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
    marginLeft: 'auto',
  },
  filledBadgeText: {
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
  },
  quickAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 3,
  },
  quickAddBtnText: {
    color: '#FFFFFF',
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
  },
  questionsSummary: {
    flexDirection: 'row',
    borderRadius: SIZES.radiusSm,
    padding: 12,
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  summaryLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  input: {
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
  inputMultiline: {
    minHeight: 80,
    paddingTop: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  questionCard: {
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  questionBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionBadgeText: {
    color: '#FFFFFF',
    fontSize: SIZES.sm,
    ...FONTS.bold,
  },
  questionLabel: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    flex: 1,
  },
  headerActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionChipText: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  addQuestionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 8,
  },
  addQuestionText: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  saveRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
    flex: 1,
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bankQCard: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default CreateTestScreen;
