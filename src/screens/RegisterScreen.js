import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';

const RegisterScreen = ({ navigation }) => {
  const { registerStudent, isLoading } = useAuth();
  const { theme } = useTheme();
  const colors = theme.colors;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    usn: '',
    college: '',
    branch: '',
    semester: '',
    password: '',
    confirmPassword: '',
  });

  const updateField = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleRegister = async () => {
    const { name, email, usn, college, branch, semester, password, confirmPassword } = formData;

    // Standard validations
    if (!name.trim()) return Platform.OS === 'web' ? window.alert('Error: Full Name is required.') : Alert.alert('Error', 'Full Name is required.');
    if (!email.trim()) return Platform.OS === 'web' ? window.alert('Error: Email address is required.') : Alert.alert('Error', 'Email address is required.');
    if (!usn.trim()) return Platform.OS === 'web' ? window.alert('Error: USN/Roll number is required.') : Alert.alert('Error', 'USN/Roll number is required.');
    if (!college.trim()) return Platform.OS === 'web' ? window.alert('Error: College name is required.') : Alert.alert('Error', 'College name is required.');
    if (!branch.trim()) return Platform.OS === 'web' ? window.alert('Error: Branch is required.') : Alert.alert('Error', 'Branch is required.');
    if (!semester.trim()) return Platform.OS === 'web' ? window.alert('Error: Year/Semester is required.') : Alert.alert('Error', 'Year/Semester is required.');
    if (!password) return Platform.OS === 'web' ? window.alert('Error: Password is required.') : Alert.alert('Error', 'Password is required.');

    if (password.length < 6) {
      return Platform.OS === 'web' ? window.alert('Error: Password must be at least 6 characters.') : Alert.alert('Error', 'Password must be at least 6 characters.');
    }
    if (password !== confirmPassword) {
      return Platform.OS === 'web' ? window.alert('Error: Passwords do not match.') : Alert.alert('Error', 'Passwords do not match.');
    }

    const result = await registerStudent({
      name: name.trim(),
      email: email.trim(),
      usn: usn.trim(),
      college: college.trim(),
      branch: branch.trim(),
      semester: semester.trim(),
      password,
    });

    if (result.success) {
      if (Platform.OS === 'web') {
        window.alert('Registration Successful: Your student account has been registered. You can now log in.');
        navigation.navigate('Login');
      } else {
        Alert.alert(
          'Registration Successful',
          'Your student account has been registered. You can now log in.',
          [{ text: 'Log In', onPress: () => navigation.navigate('Login') }]
        );
      }
    } else {
      const errorMsg = result.error || 'An error occurred.';
      if (Platform.OS === 'web') {
        window.alert(`Registration Failed: ${errorMsg}`);
      } else {
        Alert.alert('Registration Failed', errorMsg);
      }
    }
  };

  const renderInput = (label, value, onChangeText, placeholder, secure = false, icon = 'document-text-outline') => (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.inputContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
        <View style={styles.inputIconContainer}>
          <Ionicons name={icon} size={18} color={colors.primary} />
        </View>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          secureTextEntry={secure}
          autoCapitalize={secure ? 'none' : 'sentences'}
          autoCorrect={false}
        />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
      >
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.border }]}
          onPress={() => navigation.navigate('Login')}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Text style={[styles.backButtonText, { color: colors.text }]}>Back to Login</Text>
        </TouchableOpacity>

        <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Register as a student to access mock tests
        </Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {renderInput('Full Name *', formData.name, (v) => updateField('name', v), 'Enter your full name', false, 'person-outline')}
          {renderInput('Email Address *', formData.email, (v) => updateField('email', v), 'Enter your email address', false, 'mail-outline')}
          {renderInput('USN / Roll Number *', formData.usn, (v) => updateField('usn', v), 'e.g. 1RV19CS001', false, 'card-outline')}
          {renderInput('College Name *', formData.college, (v) => updateField('college', v), 'Enter college name', false, 'school-outline')}
          
          <View style={styles.row}>
            <View style={styles.half}>
              {renderInput('Branch *', formData.branch, (v) => updateField('branch', v), 'e.g. CSE', false, 'git-branch-outline')}
            </View>
            <View style={styles.half}>
              {renderInput('Year/Sem *', formData.semester, (v) => updateField('semester', v), 'e.g. 6th Sem', false, 'calendar-outline')}
            </View>
          </View>

          {renderInput('Password *', formData.password, (v) => updateField('password', v), 'Minimum 6 characters', true, 'lock-closed-outline')}
          {renderInput('Confirm Password *', formData.confirmPassword, (v) => updateField('confirmPassword', v), 'Re-enter password', true, 'lock-closed-outline')}

          <TouchableOpacity
            style={[styles.registerButton, { backgroundColor: colors.primary }]}
            onPress={handleRegister}
            disabled={isLoading}
          >
            <Text style={styles.registerButtonText}>
              {isLoading ? 'Registering...' : 'Register'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    marginBottom: 24,
    gap: 6,
  },
  backButtonText: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
  },
  title: {
    fontSize: SIZES.xxl,
    ...FONTS.bold,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: SIZES.md,
    ...FONTS.regular,
    marginBottom: 24,
  },
  card: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 24,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    borderWidth: 1,
  },
  inputIconContainer: {
    paddingLeft: 14,
    paddingRight: 2,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  registerButton: {
    paddingVertical: 14,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    marginTop: 10,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: SIZES.base,
    ...FONTS.semiBold,
  },
});

export default RegisterScreen;
