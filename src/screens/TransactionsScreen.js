import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import { paymentService } from '../services/api';

const TransactionsScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'pending', 'approved', 'rejected'

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    setLoading(true);
    const res = await paymentService.getTransactions();
    if (res.data) {
      // Sort by latest timestamp first
      const sorted = res.data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setTransactions(sorted);
    }
    setLoading(false);
  };

  const handleApprove = async (tx) => {
    Alert.alert(
      'Confirm Approval',
      `Are you sure you want to approve payment of ₹${tx.amount} by ${tx.studentName} for "${tx.testTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve & Unlock',
          onPress: async () => {
            const res = await paymentService.approveTransaction(tx.id);
            if (res.data) {
              Alert.alert('Approved', 'Payment verified successfully. Student now has access.');
              loadTransactions();
            }
          },
        },
      ]
    );
  };

  const handleReject = async (tx) => {
    Alert.alert(
      'Confirm Rejection',
      `Are you sure you want to reject the transaction UTR "${tx.transactionId}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            const res = await paymentService.rejectTransaction(tx.id);
            if (res.data) {
              Alert.alert('Rejected', 'Payment reference marked as rejected.');
              loadTransactions();
            }
          },
        },
      ]
    );
  };

  const handleCopyUTR = (utr) => {
    Clipboard.setString(utr);
    Alert.alert('Copied', 'UTR Reference ID copied to clipboard.');
  };

  // Stats calculation
  const totalRevenue = transactions
    .filter(tx => tx.status === 'approved')
    .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);

  const pendingCount = transactions.filter(tx => tx.status === 'pending').length;
  const approvedCount = transactions.filter(tx => tx.status === 'approved').length;

  // Filtered transactions
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      tx.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.transactionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.testTitle.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'approved': return 'success';
      case 'rejected': return 'danger';
      default: return 'warning';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
      >
        <ScreenHeader
          title="Student Payments"
          subtitle="Review and verify student UPI transactions to unlock test access."
        />

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={[styles.miniStat, { backgroundColor: `${colors.success}15`, borderColor: `${colors.success}30` }]}>
            <Text style={[styles.miniStatValue, { color: colors.success }]}>₹{totalRevenue}</Text>
            <Text style={[styles.miniStatLabel, { color: colors.success }]}>Revenue Earned</Text>
          </View>
          <View style={[styles.miniStat, { backgroundColor: `${colors.warning}15`, borderColor: `${colors.warning}30` }]}>
            <Text style={[styles.miniStatValue, { color: colors.warning }]}>{pendingCount}</Text>
            <Text style={[styles.miniStatLabel, { color: colors.warning }]}>Pending Verification</Text>
          </View>
          <View style={[styles.miniStat, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
            <Text style={[styles.miniStatValue, { color: colors.primary }]}>{approvedCount}</Text>
            <Text style={[styles.miniStatLabel, { color: colors.primary }]}>Approved Receipts</Text>
          </View>
        </View>

        {/* Search and Filters */}
        <View style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.searchBox, { backgroundColor: colors.borderLight }]}>
            <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search by student, UTR, or test name..."
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Filter pills */}
          <View style={styles.pillsRow}>
            {['all', 'pending', 'approved', 'rejected'].map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.pill,
                  statusFilter === status
                    ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.borderLight, borderColor: colors.border, borderWidth: 1 }
                ]}
                onPress={() => setStatusFilter(status)}
              >
                <Text
                  style={[
                    styles.pillText,
                    { color: statusFilter === status ? '#FFFFFF' : colors.textSecondary }
                  ]}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* List of transactions */}
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : filteredTransactions.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="receipt-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No transactions matching the criteria.
            </Text>
          </View>
        ) : (
          filteredTransactions.map((tx) => (
            <View
              key={tx.id}
              style={[styles.txCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.txHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.studentName, { color: colors.text }]}>{tx.studentName}</Text>
                  <Text style={[styles.testTitle, { color: colors.textSecondary }]}>{tx.testTitle}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.txAmount, { color: colors.primary }]}>₹{tx.amount}</Text>
                  <Text style={{ fontSize: 10, color: colors.textTertiary, marginTop: 2 }}>
                    {new Date(tx.timestamp).toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { borderBottomColor: colors.borderLight }]} />

              <View style={styles.utrRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="key-outline" size={14} color={colors.textTertiary} />
                  <Text style={{ color: colors.textSecondary, fontSize: 13, ...FONTS.medium }}>
                    UTR ID: {tx.transactionId}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleCopyUTR(tx.transactionId)}>
                  <Ionicons name="copy-outline" size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.txFooter}>
                <Badge value={tx.status.toUpperCase()} variant={getStatusBadgeVariant(tx.status)} />

                {tx.status === 'pending' && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: `${colors.error}15` }]}
                      onPress={() => handleReject(tx)}
                    >
                      <Ionicons name="close-circle-outline" size={16} color={colors.error} />
                      <Text style={[styles.actionBtnText, { color: colors.error }]}>Reject</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: `${colors.success}15` }]}
                      onPress={() => handleApprove(tx)}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                      <Text style={[styles.actionBtnText, { color: colors.success }]}>Approve</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  miniStat: {
    flex: 1,
    padding: 14,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    alignItems: 'center',
  },
  miniStatValue: {
    fontSize: 18,
    ...FONTS.bold,
  },
  miniStatLabel: {
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },
  filterCard: {
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZES.md,
    ...FONTS.regular,
    padding: 0,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: SIZES.radius,
  },
  pillText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  emptyContainer: {
    padding: 32,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 16,
  },
  emptyText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    textAlign: 'center',
  },
  txCard: {
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  txHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  studentName: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  testTitle: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  txAmount: {
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
  divider: {
    borderBottomWidth: 1,
    marginVertical: 12,
  },
  utrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  txFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: SIZES.radius,
    gap: 4,
  },
  actionBtnText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
});

export default TransactionsScreen;
