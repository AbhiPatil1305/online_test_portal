import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import {
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SIZES, FONTS } from '../constants/theme';

const CustomDrawerContent = (props) => {
  const { theme } = useTheme();
  const { logout, user } = useAuth();
  const colors = theme.colors;

  return (
    <View style={[styles.container, { backgroundColor: colors.drawerBg }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
          <Ionicons name="school" size={28} color="#FFFFFF" />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.appName, { color: colors.drawerText }]}>TestPortal</Text>
          <Text style={[styles.userRole, { color: colors.drawerTextSecondary }]}>
            {user?.role === 'admin' ? 'Admin Panel' : 'Student Portal'}
          </Text>
        </View>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.08)' }]} />

      {/* Menu Items */}
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.menuContent}
        showsVerticalScrollIndicator={false}
      >
        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.08)' }]} />

      {/* User Info */}
      <View style={styles.footer}>
        <View style={[styles.adminAvatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.adminAvatarText}>
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </Text>
        </View>
        <View style={styles.adminInfo}>
          <Text style={[styles.adminName, { color: colors.drawerText }]} numberOfLines={1}>
            {user?.name || 'User'}
          </Text>
          <Text style={[styles.adminEmail, { color: colors.drawerTextSecondary }]} numberOfLines={1}>
            {user?.email || 'user@testportal.com'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={logout}
          style={[styles.logoutBtn, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}
        >
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
    gap: 14,
  },
  logoContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  appName: {
    fontSize: SIZES.xl,
    ...FONTS.bold,
    letterSpacing: 0.5,
  },
  userRole: {
    fontSize: SIZES.sm,
    ...FONTS.regular,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
  },
  menuContent: {
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  adminAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminAvatarText: {
    color: '#FFFFFF',
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  adminInfo: {
    flex: 1,
  },
  adminName: {
    fontSize: SIZES.md,
    ...FONTS.semiBold,
  },
  adminEmail: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 1,
  },
  logoutBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default CustomDrawerContent;
