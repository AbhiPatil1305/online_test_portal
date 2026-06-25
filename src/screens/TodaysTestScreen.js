import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import Button from '../components/Button';
import { testsService, paymentService } from '../services/api';

const TodaysTestScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const { user } = useAuth();

  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [agreed, setAgreed] = useState(false);

  // Tab State: 'tests' or 'receipts'
  const [activeTab, setActiveTab] = useState('tests');

  // Payment states
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentTxId, setPaymentTxId] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [unlockedStatus, setUnlockedStatus] = useState({});
  const [studentTransactions, setStudentTransactions] = useState([]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, user]);

  const loadData = async () => {
    setLoading(true);
    // Load tests
    const res = await testsService.getAll();
    if (res.data) {
      // Filter active / upcoming
      const activeOnly = res.data.filter(t => t.status === 'active' || t.status === 'upcoming');
      setTests(activeOnly);

      // Check access status
      const statusMap = {};
      for (const t of activeOnly) {
        if (user) {
          const hasAccess = await paymentService.checkAccess(user.id, t.id);
          statusMap[t.id] = hasAccess;
        } else {
          statusMap[t.id] = true;
        }
      }
      setUnlockedStatus(statusMap);
    }

    // Load transactions
    if (user) {
      const txRes = await paymentService.getTransactions();
      if (txRes.data) {
        const studentTxList = txRes.data.filter(tx => tx.studentId === user.id);
        setStudentTransactions(studentTxList);
      }
    }
    setLoading(false);
  };

  const handleStartAttempt = async (test) => {
    // Check if test is paid and student hasn't paid yet
    if (test.isPaid && !unlockedStatus[test.id]) {
      setSelectedTest(test);
      setPaymentTxId('');
      setPaymentModalVisible(true);
      return;
    }

    setSelectedTest(test);
    setAgreed(false);
    setShowInstructions(true);
  };

  const submitManualPayment = async () => {
    if (!paymentTxId.trim() || paymentTxId.trim().length < 6) {
      Alert.alert('Invalid ID', 'Please enter a valid Transaction ID or UTR number (min 6 characters).');
      return;
    }

    setSubmittingPayment(true);
    const amount = selectedTest.price;
    const res = await paymentService.submitTransaction(
      user.id,
      user.name || 'Student User',
      selectedTest.id,
      selectedTest.title,
      amount,
      paymentTxId.trim()
    );

    setSubmittingPayment(false);
    setPaymentModalVisible(false);

    if (res.data) {
      if (Platform.OS === 'web') {
        window.alert('Your payment transaction reference has been logged. The teacher will verify your payment details and approve test access. You can monitor the receipt in the "My Receipts" tab.');
        loadData();
        setActiveTab('receipts');
      } else {
        Alert.alert(
          'Transaction Submitted',
          'Your payment transaction reference has been logged. The teacher will verify your payment details and approve test access. You can monitor the receipt in the "My Receipts" tab.',
          [{ text: 'OK', onPress: () => {
            loadData();
            setActiveTab('receipts');
          }}]
        );
      }
    }
  };

  const bypassPaymentDemo = async () => {
    setSubmittingPayment(true);
    const demoTxId = 'DEMO_' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const amount = selectedTest.price;
    const txRes = await paymentService.submitTransaction(
      user.id,
      user.name || 'Student User',
      selectedTest.id,
      selectedTest.title,
      amount,
      demoTxId
    );

    if (txRes.data) {
      // Auto approve immediately for demo flow
      await paymentService.approveTransaction(txRes.data.id);
    }

    setSubmittingPayment(false);
    setPaymentModalVisible(false);
    setPaymentModalVisible(false);
    if (Platform.OS === 'web') {
      window.alert('Transaction auto-approved successfully. You now have immediate access to start the test.');
      loadData();
      setAgreed(false);
      setShowInstructions(true);
    } else {
      Alert.alert(
        'Payment Approved (Demo)',
        'Transaction auto-approved successfully. You now have immediate access to start the test.',
        [{ text: 'Start Now', onPress: () => {
          loadData();
          setAgreed(false);
          setShowInstructions(true);
        }}]
      );
    }
  };

  const confirmStartTest = () => {
    if (!agreed) {
      if (Platform.OS === 'web') {
        window.alert('You must agree to the instructions before starting.');
      } else {
        Alert.alert('Agreement Required', 'You must agree to the instructions before starting.');
      }
      return;
    }
    setShowInstructions(false);
    navigation.navigate('TestInterface', { testId: selectedTest.id, testTitle: selectedTest.title });
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'approved': return 'success';
      case 'rejected': return 'danger';
      default: return 'warning';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab Selector Segment */}
      <View style={{ flexDirection: 'row', paddingHorizontal: SIZES.padding, paddingTop: 12, gap: 12 }}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'tests' ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 }
          ]}
          onPress={() => setActiveTab('tests')}
        >
          <Ionicons name="document-text" size={16} color={activeTab === 'tests' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.tabButtonText, { color: activeTab === 'tests' ? '#FFFFFF' : colors.textSecondary }]}>
            Available Tests
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'receipts' ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 }
          ]}
          onPress={() => setActiveTab('receipts')}
        >
          <Ionicons name="receipt" size={16} color={activeTab === 'receipts' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.tabButtonText, { color: activeTab === 'receipts' ? '#FFFFFF' : colors.textSecondary }]}>
            My Receipts ({studentTransactions.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
        bounces={true}
      >
        {activeTab === 'tests' ? (
          <>
            <ScreenHeader
              title="Today's Tests"
              subtitle="View and start your assigned active tests for today."
            />

            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
            ) : tests.length === 0 ? (
              <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="sparkles-outline" size={48} color={colors.textTertiary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  No tests scheduled for today! Check back later.
                </Text>
              </View>
            ) : (
              tests.map((test) => {
                const isPaid = test.isPaid;
                const isUnlocked = unlockedStatus[test.id];
                return (
                  <View
                    key={test.id}
                    style={[styles.testCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.cardHeader}>
                      <View style={styles.headerTitleGroup}>
                        <Text style={[styles.testTitle, { color: colors.text }]}>{test.title}</Text>
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, alignItems: 'center' }}>
                          <Text style={[styles.testSubject, { color: colors.textSecondary }]}>{test.subject || 'General'}</Text>
                          <Text style={{ color: colors.textTertiary }}>•</Text>
                          {isPaid ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Ionicons name="cash" size={14} color={isUnlocked ? colors.success : colors.primary} />
                              <Text style={{ color: isUnlocked ? colors.success : colors.primary, ...FONTS.bold, fontSize: 12 }}>
                                Paid (₹{test.price}) {isUnlocked ? '• Unlocked' : '• Locked'}
                              </Text>
                            </View>
                          ) : (
                            <Text style={{ color: colors.success, ...FONTS.bold, fontSize: 12 }}>Free Access</Text>
                          )}
                        </View>
                      </View>
                      <Badge value={test.status} variant="success" />
                    </View>

                    <View style={styles.detailsGrid}>
                      <View style={styles.detailItem}>
                        <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.text }]}>{test.duration} mins</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Ionicons name="list-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.text }]}>{test.questionsCount} Questions</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Ionicons name="ribbon-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.text }]}>{test.totalMarks || (test.questionsCount * 4)} Marks</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Ionicons name="alert-circle-outline" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.text }]}>
                          Neg: {test.negativeMarking || '1'}
                        </Text>
                      </View>
                    </View>

                    <Button
                      title={isPaid && !isUnlocked ? "Unlock Paid Test" : "Start Test"}
                      variant={isPaid && !isUnlocked ? "secondary" : "primary"}
                      onPress={() => handleStartAttempt(test)}
                      style={styles.startButton}
                      icon={<Ionicons name={isPaid && !isUnlocked ? "lock-open-outline" : "play-outline"} size={18} color="#FFFFFF" />}
                    />
                  </View>
                );
              })
            )}
          </>
        ) : (
          <>
            <ScreenHeader
              title="My Receipts"
              subtitle="View digital payment receipts and verification status."
            />

            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
            ) : studentTransactions.length === 0 ? (
              <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="receipt-outline" size={48} color={colors.textTertiary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  You have not submitted any test payments yet.
                </Text>
              </View>
            ) : (
              studentTransactions.map((tx) => (
                <View
                  key={tx.id}
                  style={[styles.receiptCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.receiptHeader}>
                    <View>
                      <Text style={[styles.receiptTitle, { color: colors.text }]}>{tx.testTitle}</Text>
                      <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 2 }}>
                        TX ID: {tx.id} • {new Date(tx.timestamp).toLocaleString()}
                      </Text>
                    </View>
                    <Badge value={tx.status.toUpperCase()} variant={getStatusBadgeVariant(tx.status)} />
                  </View>

                  <View style={[styles.receiptDivider, { borderBottomColor: colors.border }]} />

                  <View style={styles.receiptRow}>
                    <Text style={{ color: colors.textSecondary, ...FONTS.medium }}>Amount Paid</Text>
                    <Text style={{ color: colors.primary, ...FONTS.bold, fontSize: 16 }}>₹{tx.amount}</Text>
                  </View>

                  <View style={styles.receiptRow}>
                    <Text style={{ color: colors.textSecondary, ...FONTS.medium }}>Ref UTR Number</Text>
                    <Text style={{ color: colors.text, ...FONTS.semiBold }}>{tx.transactionId}</Text>
                  </View>

                  <View style={styles.receiptRow}>
                    <Text style={{ color: colors.textSecondary, ...FONTS.medium }}>Receipt Document</Text>
                    <Text style={{ color: colors.success, ...FONTS.semiBold }}>✓ Verified Digitally</Text>
                  </View>

                  {tx.status === 'pending' && (
                    <View style={[styles.alertBox, { backgroundColor: `${colors.warning}10`, borderColor: `${colors.warning}30` }]}>
                      <Ionicons name="information-circle" size={16} color={colors.warning} />
                      <Text style={{ color: colors.warning, fontSize: 12, flex: 1 }}>
                        Verification Pending. Teacher will approve this receipt shortly to unlock the test.
                      </Text>
                    </View>
                  )}

                  {tx.status === 'approved' && (
                    <View style={[styles.alertBox, { backgroundColor: `${colors.success}10`, borderColor: `${colors.success}30` }]}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                      <Text style={{ color: colors.success, fontSize: 12, flex: 1 }}>
                        Receipt approved! You can now start this test in the "Available Tests" tab.
                      </Text>
                    </View>
                  )}

                  {tx.status === 'rejected' && (
                    <View style={[styles.alertBox, { backgroundColor: `${colors.error}10`, borderColor: `${colors.error}30` }]}>
                      <Ionicons name="alert-circle" size={16} color={colors.error} />
                      <Text style={{ color: colors.error, fontSize: 12, flex: 1 }}>
                        Receipt rejected. Please verify the UPI Reference ID or contact the test administrator.
                      </Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* ======================================= */}
      {/* 💳 paid exam payment verification modal  */}
      {/* ======================================= */}
      {selectedTest && (
        <Modal
          visible={paymentModalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setPaymentModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <ScrollView style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border, maxHeight: '90%' }]}>
              <View style={[styles.modalHeader, { justifyContent: 'space-between', marginBottom: 16 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name="card" size={24} color={colors.primary} />
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Unlock Paid Exam</Text>
                </View>
                <TouchableOpacity onPress={() => setPaymentModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.testNameTitle, { color: colors.text, ...FONTS.bold, fontSize: 16 }]}>
                {selectedTest.title}
              </Text>

              <View style={[styles.amountCard, { backgroundColor: colors.borderLight }]}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, ...FONTS.medium }}>MANDATORY ENTRANCE FEE</Text>
                <Text style={{ color: colors.primary, fontSize: 28, ...FONTS.bold }}>₹{selectedTest.price}</Text>
              </View>

              <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginBottom: 16, textAlign: 'center' }}>
                Scan the QR code below using any UPI App (GPay, PhonePe, Paytm, BHIM) to complete the transfer, then enter the Ref/UTR Number.
              </Text>

              {/* QR Code Container */}
              <View style={{ alignItems: 'center', marginVertical: 16, gap: 8 }}>
                <Image
                  source={{ uri: selectedTest.paymentQrUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=teacher@upi%26pn=Teacher%26am=${selectedTest.price}%26cu=INR` }}
                  style={{ width: 180, height: 180, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
                />
                <Text style={{ fontSize: 11, color: colors.textTertiary, ...FONTS.medium }}>
                  UPI Address: teacher@upi
                </Text>
              </View>

              <View style={[styles.fieldGroup, { marginTop: 12 }]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Transaction UTR / Ref Number *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceElevated,
                      color: colors.text,
                      borderColor: colors.border,
                      paddingVertical: 10,
                    },
                  ]}
                  value={paymentTxId}
                  onChangeText={setPaymentTxId}
                  placeholder="Enter 12-digit UPI Transaction Ref ID"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>

              {submittingPayment ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 16 }} />
              ) : (
                <View style={{ gap: 10, marginVertical: 16 }}>
                  <Button
                    title="Submit Payment Reference"
                    variant="primary"
                    onPress={submitManualPayment}
                  />
                  <Button
                    title="Demo Bypass (Auto-Approve)"
                    variant="outline"
                    onPress={bypassPaymentDemo}
                    style={{ borderColor: colors.success }}
                    textStyle={{ color: colors.success }}
                    icon={<Ionicons name="sparkles" size={16} color={colors.success} />}
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>
      )}

      {/* Instructions Overlay Modal */}
      {selectedTest && (
        <Modal
          visible={showInstructions}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowInstructions(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.modalHeader}>
                <Ionicons name="warning" size={24} color={colors.warning} />
                <Text style={[styles.modalTitle, { color: colors.text }]}>Test Instructions</Text>
              </View>

              <Text style={[styles.testNameTitle, { color: colors.primary }]}>{selectedTest.title}</Text>

              <View style={styles.instructionsContainer}>
                {(Array.isArray(selectedTest.instructions) ? selectedTest.instructions : [
                  'This test cannot be paused once started.',
                  'Refreshing or navigating away may automatically submit the test.',
                  'Only one attempt is allowed per student.',
                  'The test will automatically submit when the countdown timer reaches zero.',
                ]).map((inst, index) => (
                  <View key={index} style={styles.instRow}>
                    <Text style={[styles.bullet, { color: colors.textSecondary }]}>•</Text>
                    <Text style={[styles.instText, { color: colors.textSecondary }]}>{inst}</Text>
                  </View>
                ))}
              </View>

              {/* Agreement checkbox */}
              <TouchableOpacity
                style={styles.agreeRow}
                onPress={() => setAgreed(!agreed)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={agreed ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={agreed ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.agreeText, { color: colors.text }]}>
                  I agree to follow all instructions and will not minimize/refresh the screen.
                </Text>
              </TouchableOpacity>

              <View style={styles.modalActions}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setShowInstructions(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Agree & Start"
                  variant="primary"
                  onPress={confirmStartTest}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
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
  emptyContainer: {
    padding: 32,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 12,
  },
  emptyText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    textAlign: 'center',
  },
  testCard: {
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
  headerTitleGroup: {
    flex: 1,
    paddingRight: 8,
  },
  testTitle: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  testSubject: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '45%',
  },
  detailText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  startButton: {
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
    maxWidth: 500,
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
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  testNameTitle: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: 16,
  },
  instructionsContainer: {
    gap: 10,
    marginBottom: 20,
  },
  instRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bullet: {
    fontSize: SIZES.base,
    lineHeight: 18,
  },
  instText: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    flex: 1,
    lineHeight: 18,
  },
  agreeRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    marginBottom: 24,
  },
  agreeText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    flex: 1,
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: SIZES.radius,
    gap: 6,
    flex: 1,
  },
  tabButtonText: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  receiptCard: {
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  receiptTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  receiptDivider: {
    borderBottomWidth: 1,
    marginVertical: 14,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    gap: 8,
    marginTop: 12,
  },
  amountCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radius,
    paddingVertical: 16,
    marginBottom: 16,
  },
  fieldGroup: {
    marginBottom: 16,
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
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
});

export default TodaysTestScreen;
