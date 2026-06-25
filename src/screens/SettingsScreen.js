import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';

const SettingsScreen = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const colors = theme.colors;

  const [websiteName, setWebsiteName] = useState('TestPortal');
  const [leaderboardVisible, setLeaderboardVisible] = useState(true);
  const [defaultDuration, setDefaultDuration] = useState('60');

  const handleSave = () => {
    Alert.alert('Settings Saved', 'Your settings have been updated successfully.');
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: logout,
        },
      ],
    );
  };

  const SettingItem = ({ icon, iconColor, title, subtitle, rightComponent }) => (
    <View style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: colors.text }]}>{title}</Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: colors.textTertiary }]}>{subtitle}</Text>
        )}
      </View>
      {rightComponent}
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={true}
      bounces={true}
    >
      <ScreenHeader
        title="Settings"
        subtitle="Manage portal preferences"
      />

      {/* General Settings */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="settings" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>General</Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Website Name</Text>
          <TextInput
            style={[styles.input, {
              backgroundColor: colors.surfaceElevated,
              color: colors.text,
              borderColor: colors.border,
            }]}
            value={websiteName}
            onChangeText={setWebsiteName}
            placeholder="Enter website name"
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Default Test Duration (minutes)</Text>
          <TextInput
            style={[styles.input, {
              backgroundColor: colors.surfaceElevated,
              color: colors.text,
              borderColor: colors.border,
            }]}
            value={defaultDuration}
            onChangeText={setDefaultDuration}
            placeholder="60"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Appearance */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="color-palette" size={20} color={colors.secondary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        </View>

        <SettingItem
          icon={isDark ? 'moon' : 'sunny'}
          iconColor={isDark ? '#A78BFA' : '#F59E0B'}
          title="Dark Mode"
          subtitle={isDark ? 'Dark theme is active' : 'Light theme is active'}
          rightComponent={
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: `${colors.primary}50` }}
              thumbColor={isDark ? colors.primary : '#F4F3F4'}
            />
          }
        />
      </View>

      {/* Visibility */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="eye" size={20} color={colors.info} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Visibility</Text>
        </View>

        <SettingItem
          icon="trophy"
          iconColor={colors.warning}
          title="Leaderboard Visibility"
          subtitle={leaderboardVisible ? 'Visible to students' : 'Hidden from students'}
          rightComponent={
            <Switch
              value={leaderboardVisible}
              onValueChange={setLeaderboardVisible}
              trackColor={{ false: colors.border, true: `${colors.primary}50` }}
              thumbColor={leaderboardVisible ? colors.primary : '#F4F3F4'}
            />
          }
        />
      </View>

      {/* Admin Info */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="person" size={20} color={colors.accent} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
        </View>

        <SettingItem
          icon="person-circle"
          iconColor={colors.primary}
          title="Admin User"
          subtitle="admin@testportal.com"
          rightComponent={
            <View style={[styles.roleBadge, { backgroundColor: `${colors.primary}15` }]}>
              <Text style={[styles.roleText, { color: colors.primary }]}>Admin</Text>
            </View>
          }
        />

        <SettingItem
          icon="information-circle"
          iconColor={colors.info}
          title="App Version"
          subtitle="v1.0.0"
        />
      </View>

      {/* Actions */}
      <View style={styles.actionButtons}>
        <Button
          title="Save Settings"
          variant="primary"
          onPress={handleSave}
          icon={<Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />}
          style={{ flex: 1 }}
        />
      </View>

      {/* Logout */}
      <TouchableOpacity
        style={[styles.logoutButton, { borderColor: colors.error }]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.error} />
        <Text style={[styles.logoutText, { color: colors.error }]}>Logout</Text>
      </TouchableOpacity>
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
  section: {
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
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
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: SIZES.md,
    ...FONTS.medium,
  },
  settingSubtitle: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: {
    fontSize: SIZES.xs,
    ...FONTS.semiBold,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    gap: 8,
    marginBottom: 16,
  },
  logoutText: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default SettingsScreen;
