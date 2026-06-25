import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';

const StudentProfileScreen = () => {
  const { user, updateStudentProfile } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  // Profile Edit fields
  const [fullName, setFullName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const handleUpdateProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Validation Error', 'Full Name is required.');
      return;
    }
    setUpdatingProfile(true);
    try {
      const res = await updateStudentProfile({ name: fullName.trim() });
      if (res?.error) {
        Alert.alert('Error', res.error.message || 'Failed to update profile.');
      } else {
        setIsEditingProfile(false);
        Alert.alert('Success', 'Profile updated successfully.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'An error occurred while updating profile.');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) return Alert.alert('Error', 'Current password is required.');
    if (!newPassword || newPassword.length < 6) {
      return Alert.alert('Error', 'New password must be at least 6 characters.');
    }
    if (newPassword !== confirmPassword) {
      return Alert.alert('Error', 'New passwords do not match.');
    }

    setUpdatingPassword(true);
    try {
      const res = await updateStudentProfile({ password: newPassword });
      if (res?.error) {
        Alert.alert('Error', res.error.message || 'Failed to update password.');
      } else {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setIsChangingPassword(false);
        Alert.alert('Success', 'Password updated successfully.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'An error occurred while changing password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const renderInfoField = (label, value, icon, editable = false) => (
    <View style={styles.infoField}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.fieldValueContainer,
          {
            backgroundColor: editable ? colors.surfaceElevated : colors.borderLight,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name={icon} size={18} color={colors.primary} style={styles.fieldIcon} />
        <Text style={[styles.fieldValueText, { color: editable ? colors.text : colors.textSecondary }]}>
          {value}
        </Text>
      </View>
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.contentContainer,
        Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' },
      ]}
      showsVerticalScrollIndicator={true}
    >
      <ScreenHeader
        title="Student Profile"
        subtitle="Manage your personal details and account settings."
      />

      {/* Avatar Header section */}
      <View style={[styles.avatarSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarLetter}>
            {user?.name ? user.name.charAt(0).toUpperCase() : 'S'}
          </Text>
        </View>
        <Text style={[styles.profileName, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[styles.profileRole, { color: colors.textSecondary }]}>
          USN: {user?.usn || '1RV19CS001'}
        </Text>
      </View>

      {/* Profile Details Form */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Personal Information</Text>
          {!isEditingProfile && (
            <TouchableOpacity onPress={() => setIsEditingProfile(true)}>
              <Text style={[styles.editLink, { color: colors.primary }]}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        {isEditingProfile ? (
          <View style={styles.editForm}>
            <View style={styles.infoField}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Full Name</Text>
              <TextInput
                style={[
                  styles.profileInput,
                  { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                ]}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter Full Name"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
            <View style={styles.actionRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => {
                  setFullName(user?.name || '');
                  setIsEditingProfile(false);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                variant="primary"
                onPress={handleUpdateProfile}
                loading={updatingProfile}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <View style={styles.detailsList}>
            {renderInfoField('Full Name', user?.name, 'person-outline')}
            {renderInfoField('Email Address', user?.email, 'mail-outline')}
            {renderInfoField('USN / Roll Number', user?.usn, 'card-outline')}
            {renderInfoField('College Name', user?.college, 'school-outline')}
            {renderInfoField('Branch', user?.branch, 'git-branch-outline')}
            {renderInfoField('Year/Semester', user?.semester, 'calendar-outline')}
          </View>
        )}
      </View>

      {/* Change Password Card */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TouchableOpacity
          style={styles.collapsibleHeader}
          onPress={() => setIsChangingPassword(!isChangingPassword)}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>Change Password</Text>
          <Ionicons
            name={isChangingPassword ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.text}
          />
        </TouchableOpacity>

        {isChangingPassword && (
          <View style={[styles.editForm, { marginTop: 12 }]}>
            <View style={styles.infoField}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Current Password</Text>
              <TextInput
                style={[
                  styles.profileInput,
                  { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                ]}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                placeholderTextColor={colors.textTertiary}
                secureTextEntry={true}
              />
            </View>
            <View style={styles.infoField}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>New Password</Text>
              <TextInput
                style={[
                  styles.profileInput,
                  { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                ]}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Minimum 6 characters"
                placeholderTextColor={colors.textTertiary}
                secureTextEntry={true}
              />
            </View>
            <View style={styles.infoField}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Confirm New Password</Text>
              <TextInput
                style={[
                  styles.profileInput,
                  { backgroundColor: colors.surfaceElevated, color: colors.text, borderColor: colors.border },
                ]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter new password"
                placeholderTextColor={colors.textTertiary}
                secureTextEntry={true}
              />
            </View>

            <Button
              title="Update Password"
              variant="primary"
              onPress={handleChangePassword}
              loading={updatingPassword}
              style={{ marginTop: 8 }}
            />
          </View>
        )}
      </View>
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
  avatarSection: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 24,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarLetter: {
    fontSize: 32,
    color: '#FFFFFF',
    ...FONTS.bold,
  },
  profileName: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
  },
  profileRole: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginTop: 4,
  },
  card: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  collapsibleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  editLink: {
    fontSize: SIZES.sm,
    ...FONTS.semiBold,
  },
  detailsList: {
    gap: 14,
  },
  infoField: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  fieldValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  fieldIcon: {
    marginRight: 10,
  },
  fieldValueText: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  editForm: {
    gap: 12,
  },
  profileInput: {
    borderWidth: 1,
    borderRadius: SIZES.radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});

export default StudentProfileScreen;
