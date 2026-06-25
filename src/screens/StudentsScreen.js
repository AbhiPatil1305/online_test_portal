import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Modal, TextInput, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import SearchBar from '../components/SearchBar';
import Badge from '../components/Badge';
import { studentsService, resultsService } from '../services/api';
import { supabase } from '../services/supabase';

const StudentsScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [studentsData, setStudentsData] = useState([]);
  // State for edit modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  // State for view modal
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [studentAttempts, setStudentAttempts] = useState([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [viewStudent, setViewStudent] = useState(null);

  const loadStudents = async () => {
    try {
      const { data, error } = await studentsService.getAll();
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load students.');
      } else {
        setStudentsData(data || []);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = studentsData.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.usn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.college.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleView = async (student) => {
    setViewStudent(student);
    setAttemptsLoading(true);
    const { data, error } = await resultsService.getByStudentId(student.id);
    if (error) {
      Alert.alert('Error', error.message || 'Failed to load attempts');
      setAttemptsLoading(false);
      return;
    }
    setStudentAttempts(data || []);
    setViewModalVisible(true);
    setAttemptsLoading(false);
  };

  const handleEdit = (student) => {
    // Open modal pre-filled with student data
    setSelectedStudent(student);
    setEditName(student.name);
    setEditEmail(student.email);
    setEditCollege(student.college);
    setEditPhotoUrl(student.photo_url || '');
    setEditModalVisible(true);
  };

  const handleDisable = async (student) => {
  console.log('handleDisable invoked for id:', student.id);
  // Platform‑aware confirmation (web vs native)
  const confirm = Platform.OS === 'web' ? window.confirm(`Are you sure you want to ${student.status === 'disabled' ? 'enable' : 'disable'} ${student.name}?`) : true;
  if (!confirm) return;
  console.log('Disable confirmation pressed');
  try {
    setLoading(true);
    const newStatus = student.status === 'disabled' ? 'active' : 'disabled';
    const { error } = await studentsService.update(student.id, { status: newStatus });
    if (error) {
      console.log('Disable error:', error);
      Alert.alert('Error', error.message || 'Failed to update status.');
    } else {
      console.log('Disable successful, reloading students');
      await loadStudents();
    }
  } catch (e) {
    console.log('Exception during disable:', e);
    Alert.alert('Error', e.message || 'Unexpected error while disabling.');
  } finally {
    setLoading(false);
  }
};

const handleDelete = async (student) => {
  console.log('handleDelete invoked for id:', student.id);
  const confirm = Platform.OS === 'web' ? window.confirm(`Are you sure you want to delete ${student.name}? This action cannot be undone.`) : true;
  if (!confirm) return;
  console.log('Delete confirmation pressed');
  try {
    setLoading(true);
    // Call server‑side RPC that runs with service_role and performs all cascade deletes
    const { data, error } = await supabase.rpc('delete_student', { p_student_id: student.id });
    if (error) {
      console.log('RPC delete error:', error);
      Alert.alert('Error', error.message || 'Failed to delete student via RPC.');
      return;
    }
    console.log('RPC delete result:', data);
    // Optimistically remove from UI state
    setStudentsData(prev => prev.filter(s => s.id !== student.id));
    // Refresh list to stay in sync with server
    await loadStudents();
  } catch (e) {
    console.log('Exception during delete:', e);
    Alert.alert('Error', e.message || 'Unexpected error while deleting.');
  } finally {
    setLoading(false);
  }
};

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Edit Modal UI
  const renderEditModal = () => (
    <Modal
      visible={editModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setEditModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Student</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="Name"
            placeholderTextColor={colors.textTertiary}
            value={editName}
            onChangeText={setEditName}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="Email"
            placeholderTextColor={colors.textTertiary}
            value={editEmail}
            onChangeText={setEditEmail}
            keyboardType="email-address"
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="College"
            placeholderTextColor={colors.textTertiary}
            value={editCollege}
            onChangeText={setEditCollege}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="Photo URL"
            placeholderTextColor={colors.textTertiary}
            value={editPhotoUrl}
            onChangeText={setEditPhotoUrl}
          />
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: `${colors.info}15` }]}
              onPress={async () => {
                if (!selectedStudent) return;
                setLoading(true);
                const { error } = await studentsService.update(selectedStudent.id, {
                  name: editName,
                  email: editEmail,
                  college: editCollege,
                  photo_url: editPhotoUrl,
                });
                if (error) {
                  Alert.alert('Error', error.message || 'Failed to update student.');
                } else {
                  loadStudents();
                  setEditModalVisible(false);
                }
                setLoading(false);
              }}
            >
              <Text style={[styles.actionText, { color: colors.info }]}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: `${colors.error}15` }]}
              onPress={() => setEditModalVisible(false)}
            >
              <Text style={[styles.actionText, { color: colors.error }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
         </View>
       </View>
     </Modal>
   );

  // View Modal UI
  const renderViewModal = () => (
    <Modal
      visible={viewModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setViewModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Student Details</Text>
          {viewStudent && (
            <View style={{ marginBottom: 12 }}>
              {viewStudent.photo_url ? (
                <Image source={{ uri: viewStudent.photo_url }} style={styles.avatar} />
              ) : null}
              <Text style={[styles.detailText, { color: colors.text }]}>Name: {viewStudent.name}</Text>
              <Text style={[styles.detailText, { color: colors.text }]}>USN: {viewStudent.usn}</Text>
              <Text style={[styles.detailText, { color: colors.text }]}>Email: {viewStudent.email}</Text>
              <Text style={[styles.detailText, { color: colors.text }]}>College: {viewStudent.college}</Text>
            </View>
          )}
          {attemptsLoading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <FlatList
              data={studentAttempts}
              keyExtractor={(item) => item.id?.toString()}
              ListEmptyComponent={<Text style={{ color: colors.textSecondary }}>No attempts found.</Text>}
              renderItem={({ item }) => (
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ color: colors.text }}>{`Test: ${item.test_name}`}</Text>
                  <Text style={{ color: colors.textSecondary }}>{`Score: ${item.score}%`}</Text>
                  <Text style={{ color: colors.textTertiary }}>{`Rank: ${item.rank}`}</Text>
                </View>
              )}
            />
          )}
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: `${colors.error}15` }]}
              onPress={() => setViewModalVisible(false)}
            >
              <Text style={[styles.actionText, { color: colors.error }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
    

  return (
    <>
      {renderEditModal()}
      {renderViewModal()}
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
        bounces={true}
      >
        <ScreenHeader
          title="Students"
          subtitle={`${filteredStudents.length} students registered`}
        />

        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by name, USN, email, or college..."
        />

        {filteredStudents.map((student) => (
          <View
            key={student.id}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {/* Student Info */}
            <View style={styles.cardHeader}>
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarText}>
                  {student.name.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              <View style={styles.studentInfo}>
                <Text style={[styles.studentName, { color: colors.text }]}>{student.name}</Text>
                <Text style={[styles.studentUsn, { color: colors.textSecondary }]}>{student.usn}</Text>
              </View>
              <Badge text={student.status} variant={student.status} />
            </View>

            {/* Student Details */}
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Ionicons name="mail-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.detailText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {student.email}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="school-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.detailText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {student.college}
                </Text>
              </View>
            </View>

            {/* Stats Row */}
            <View style={[styles.statsRow, { backgroundColor: colors.borderLight }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{student.testsAttempted}</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Tests</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{student.avgScore}%</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Avg Score</Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.info}15` }]}
                onPress={() => handleView(student)}
              >
                <Ionicons name="eye-outline" size={16} color={colors.info} />
                <Text style={[styles.actionText, { color: colors.info }]}>View</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.primary}15` }]}
                onPress={() => handleEdit(student)}
              >
                <Ionicons name="create-outline" size={16} color={colors.primary} />
                <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.warning}15` }]}
                onPress={() => handleDisable(student)}
              >
                <Ionicons name="ban-outline" size={16} color={colors.warning} />
                <Text style={[styles.actionText, { color: colors.warning }]}>Disable</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${colors.error}15` }]}
                onPress={() => handleDelete(student)}
              >
                <Ionicons name="trash-outline" size={16} color={colors.error} />
                <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {filteredStudents.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="search" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No students found
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
              Try adjusting your search query
            </Text>
          </View>
        )}
      </ScrollView>
    </>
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
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff', // fallback color
    borderRadius: SIZES.radiusLg,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
    marginBottom: 12,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    padding: 8,
    marginBottom: 12,
    // color will be applied inline
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: SIZES.radiusSm,
  },
  card: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: SIZES.md,
    ...FONTS.bold,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
  studentUsn: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  detailsGrid: {
    gap: 6,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: SIZES.radiusSm,
    padding: 12,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: SIZES.lg,
    ...FONTS.bold,
  },
  statLabel: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    marginHorizontal: 12,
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
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    gap: 4,
  },
  actionText: {
    fontSize: SIZES.xs,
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
  emptySubtext: {
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
});

export default StudentsScreen;
