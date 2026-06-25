import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const { height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const [role, setRole]                   = useState('student');
  const [email, setEmail]                 = useState('');
  const [password, setPassword]           = useState('');
  const [showPassword, setShowPassword]   = useState(false);
  const { login, isLoading, error, clearError } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  // Animations
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, friction: 4, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleRoleSwitch = (newRole) => {
    setRole(newRole);
    setEmail('');
    setPassword('');
    clearError();
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      if (Platform.OS === 'web') window.alert('Missing Fields: Please enter your email and password.');
      else Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }

    // Very basic validation just to catch completely mangled emails, let Supabase handle the rest
    if (!email.includes('@')) {
      if (Platform.OS === 'web') window.alert('Invalid Email: Please enter a valid email address.');
      else Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    const res = await login(email.trim().toLowerCase(), password);

    if (res?.success) {
      // Navigation happens automatically via AppNavigator when user state updates
      // But verify the role matches the selected tab
      if (res.role !== role) {
        if (Platform.OS === 'web') {
          window.alert(`Wrong Portal: This account is a ${res.role} account. You selected ${role} login. Redirecting correctly.`);
        } else {
          Alert.alert(
            'Wrong Portal',
            `This account is a ${res.role} account. You selected ${role} login. Redirecting correctly.`
          );
        }
      }
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      if (Platform.OS === 'web') window.alert('Enter Email: Please enter your email address first, then tap Forgot Password.');
      else Alert.alert('Enter Email', 'Please enter your email address first, then tap Forgot Password.');
      return;
    }
    const { supabase } = await import('../services/supabase');
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (resetErr) {
      if (Platform.OS === 'web') window.alert(`Error: ${resetErr.message}`);
      else Alert.alert('Error', resetErr.message);
    } else {
      if (Platform.OS === 'web') window.alert('Email Sent: Password reset instructions have been sent to your email.');
      else Alert.alert('Email Sent', 'Password reset instructions have been sent to your email.');
    }
  };

  const isFormValid = email.trim().length > 0 && password.trim().length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background blobs */}
      <View style={styles.bgCircle1} />
      <View style={styles.bgCircle2} />
      <View style={styles.bgCircle3} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <Animated.View
          style={[
            styles.content,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Logo */}
          <Animated.View style={[styles.logoContainer, { transform: [{ scale: logoScale }] }]}>
            <View style={styles.logoWrapper}>
              <View style={styles.logoIcon}>
                <Ionicons name="school" size={36} color="#FFFFFF" />
              </View>
            </View>
            <Text style={styles.appName}>TestPortal</Text>
            <Text style={styles.appTagline}>
              {role === 'admin' ? 'Admin Dashboard' : 'Student Portal'}
            </Text>
          </Animated.View>

          {/* Login Card */}
          <View style={styles.loginCard}>

            {/* Role Switcher */}
            <View style={styles.roleContainer}>
              {['student', 'admin'].map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleButton, role === r && styles.roleButtonActive]}
                  onPress={() => handleRoleSwitch(r)}
                >
                  <Ionicons
                    name={r === 'admin' ? 'shield-checkmark' : 'person'}
                    size={15}
                    color={role === r ? '#FFFFFF' : '#6B7280'}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={[styles.roleButtonText, role === r && styles.roleButtonTextActive]}>
                    {r === 'admin' ? 'Admin' : 'Student'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.loginTitle}>Welcome Back</Text>
            <Text style={styles.loginSubtitle}>
              Sign in as {role === 'admin' ? 'Administrator' : 'Student'} with your email
            </Text>

            {/* Error Banner */}
            {error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="mail-outline" size={20} color="#6C63FF" />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email Address"
                placeholderTextColor="#6B7280"
                value={email}
                onChangeText={(t) => { setEmail(t); if (error) clearError(); }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#6C63FF" />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#6B7280"
                value={password}
                onChangeText={(t) => { setPassword(t); if (error) clearError(); }}
                secureTextEntry={!showPassword}
                autoComplete="password"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Forgot Password */}
            <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotRow}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[styles.loginButton, (!isFormValid || isLoading) && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={isLoading || !isFormValid}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <View style={styles.loadingDots}>
                  <View style={[styles.dot, styles.dot1]} />
                  <View style={[styles.dot, styles.dot2]} />
                  <View style={[styles.dot, styles.dot3]} />
                </View>
              ) : (
                <>
                  <Text style={styles.loginButtonText}>Sign In</Text>
                  <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>

            {/* Register link — students only */}
            {role === 'student' && (
              <View style={styles.registerContainer}>
                <Text style={styles.registerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.registerLink}>Register Now</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Admin info note */}
            {role === 'admin' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={15} color="#6B7280" />
                <Text style={styles.infoText}>
                  Admin accounts are created by the system administrator.
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.footer}>© 2026 TestPortal. All rights reserved.</Text>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#0F0F1A' },
  bgCircle1:        { position: 'absolute', top: -100, right: -80, width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(108, 99, 255, 0.08)' },
  bgCircle2:        { position: 'absolute', bottom: -50, left: -100, width: 250, height: 250, borderRadius: 125, backgroundColor: 'rgba(0, 212, 170, 0.06)' },
  bgCircle3:        { position: 'absolute', top: height * 0.4, right: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255, 107, 107, 0.05)' },
  keyboardView:     { flex: 1 },
  content:          { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  logoContainer:    { alignItems: 'center', marginBottom: 24 },
  logoWrapper:      { marginBottom: 12 },
  logoIcon:         { width: 64, height: 64, borderRadius: 18, backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center', shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  appName:          { fontSize: 30, color: '#FFFFFF', ...FONTS.bold, letterSpacing: 1 },
  appTagline:       { fontSize: SIZES.md, color: 'rgba(255,255,255,0.5)', ...FONTS.regular, marginTop: 4 },
  loginCard:        { backgroundColor: '#1A1A2E', borderRadius: SIZES.radiusXl, padding: 24, borderWidth: 1, borderColor: 'rgba(108, 99, 255, 0.15)' },
  roleContainer:    { flexDirection: 'row', backgroundColor: '#252540', borderRadius: SIZES.radius, padding: 4, marginBottom: 20 },
  roleButton:       { flex: 1, flexDirection: 'row', paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radius - 2 },
  roleButtonActive: { backgroundColor: '#6C63FF' },
  roleButtonText:   { fontSize: SIZES.sm, color: '#6B7280', ...FONTS.semiBold },
  roleButtonTextActive: { color: '#FFFFFF' },
  loginTitle:       { fontSize: SIZES.xl, color: '#FFFFFF', ...FONTS.bold, marginBottom: 4 },
  loginSubtitle:    { fontSize: SIZES.sm, color: 'rgba(255,255,255,0.5)', ...FONTS.regular, marginBottom: 20 },
  errorContainer:   { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: SIZES.radiusSm, padding: 12, marginBottom: 16, gap: 8, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)' },
  errorText:        { color: '#EF4444', fontSize: SIZES.sm, ...FONTS.medium, flex: 1 },
  inputContainer:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#252540', borderRadius: SIZES.radius, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(108, 99, 255, 0.1)' },
  inputIconContainer:{ paddingLeft: 16, paddingRight: 4 },
  input:            { flex: 1, paddingVertical: 14, paddingHorizontal: 12, fontSize: SIZES.base, color: '#FFFFFF', ...FONTS.regular },
  eyeButton:        { padding: 14 },
  forgotRow:        { alignItems: 'flex-end', marginBottom: 20, marginTop: -4 },
  forgotPasswordText:{ color: '#6C63FF', fontSize: SIZES.sm, ...FONTS.medium },
  loginButton:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#6C63FF', borderRadius: SIZES.radius, paddingVertical: 14, gap: 8, shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  loginButtonDisabled:{ opacity: 0.5 },
  loginButtonText:  { color: '#FFFFFF', fontSize: SIZES.base, ...FONTS.semiBold },
  loadingDots:      { flexDirection: 'row', gap: 4 },
  dot:              { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  dot1:             { opacity: 0.4 },
  dot2:             { opacity: 0.6 },
  dot3:             { opacity: 0.8 },
  registerContainer:{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  registerText:     { color: 'rgba(255,255,255,0.5)', fontSize: SIZES.sm, ...FONTS.regular },
  registerLink:     { color: '#6C63FF', fontSize: SIZES.sm, ...FONTS.semiBold },
  infoBox:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16, gap: 6 },
  infoText:         { color: '#6B7280', fontSize: SIZES.xs, ...FONTS.regular, flex: 1 },
  footer:           { textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: SIZES.xs, marginTop: 24, ...FONTS.regular },
});

export default LoginScreen;
