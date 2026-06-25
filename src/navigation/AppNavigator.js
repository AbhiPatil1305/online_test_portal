import React from 'react';
import { TouchableOpacity, View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../constants/theme';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';

// Admin Screens
import DashboardScreen from '../screens/DashboardScreen';
import StudentsScreen from '../screens/StudentsScreen';
import TestsScreen from '../screens/TestsScreen';
import CreateTestScreen from '../screens/CreateTestScreen';
import ResultsScreen from '../screens/ResultsScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import AnnouncementsScreen from '../screens/AnnouncementsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import QuestionBankScreen from '../screens/QuestionBankScreen';
import TransactionsScreen from '../screens/TransactionsScreen';

// Student Screens
import StudentDashboardScreen from '../screens/StudentDashboardScreen';
import TodaysTestScreen from '../screens/TodaysTestScreen';
import TestInterfaceScreen from '../screens/TestInterfaceScreen';
import TestSubmitSuccessScreen from '../screens/TestSubmitSuccessScreen';
import StudentResultsScreen from '../screens/StudentResultsScreen';
import TestHistoryScreen from '../screens/TestHistoryScreen';
import StudentLeaderboardScreen from '../screens/StudentLeaderboardScreen';
import StudentAnnouncementsScreen from '../screens/StudentAnnouncementsScreen';
import StudentProfileScreen from '../screens/StudentProfileScreen';
import TestLeaderboardScreen from '../screens/TestLeaderboardScreen';

// Custom Drawer
import CustomDrawerContent from './CustomDrawerContent';

const Drawer = createDrawerNavigator();
const Stack = createStackNavigator();

const getScreenOptions = (colors) => ({
  headerStyle: {
    backgroundColor: colors.surface,
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTintColor: colors.text,
  headerTitleStyle: {
    ...FONTS.semiBold,
    fontSize: 18,
  },
});

const getDrawerScreenOptions = (colors) => ({
  drawerActiveTintColor: colors.drawerActiveText,
  drawerInactiveTintColor: colors.drawerTextSecondary,
  drawerActiveBackgroundColor: colors.drawerActive,
  drawerItemStyle: {
    borderRadius: 12,
    marginHorizontal: 4,
    marginVertical: 2,
    paddingLeft: 4,
  },
  drawerLabelStyle: {
    ...FONTS.medium,
    fontSize: 14,
    marginLeft: -8,
  },
  ...getScreenOptions(colors),
});

const createDrawerIcon = (iconName) => ({ color, size }) => (
  <Ionicons name={iconName} size={size - 2} color={color} />
);

// Admin Navigation Stacks
const TestsStackNavigator = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Stack.Navigator screenOptions={getScreenOptions(colors)}>
      <Stack.Screen
        name="TestsList"
        component={TestsScreen}
        options={({ navigation }) => ({
          title: 'Tests',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.openDrawer()}
              style={{ marginLeft: 16 }}
            >
              <Ionicons name="menu" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="CreateTest"
        component={CreateTestScreen}
        options={({ route }) => ({
          title: route?.params?.test ? 'Edit Test' : 'Create Test',
        })}
      />
      <Stack.Screen
        name="TestLeaderboard"
        component={TestLeaderboardScreen}
        options={{
          title: 'Test Leaderboard',
        }}
      />
    </Stack.Navigator>
  );
};

const ResultsStackNavigator = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Stack.Navigator screenOptions={getScreenOptions(colors)}>
      <Stack.Screen
        name="ResultsList"
        component={ResultsScreen}
        options={({ navigation }) => ({
          title: 'Results',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.openDrawer()}
              style={{ marginLeft: 16 }}
            >
              <Ionicons name="menu" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="TestLeaderboard"
        component={TestLeaderboardScreen}
        options={{
          title: 'Test Leaderboard',
        }}
      />
    </Stack.Navigator>
  );
};

// Student Navigation Stacks
const TodaysTestStackNavigator = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Stack.Navigator screenOptions={getScreenOptions(colors)}>
      <Stack.Screen
        name="TodaysTestList"
        component={TodaysTestScreen}
        options={({ navigation }) => ({
          title: "Today's Test",
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.openDrawer()}
              style={{ marginLeft: 16 }}
            >
              <Ionicons name="menu" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="TestInterface"
        component={TestInterfaceScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="TestSubmitSuccess"
        component={TestSubmitSuccessScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="TestLeaderboard"
        component={TestLeaderboardScreen}
        options={{
          title: 'Test Leaderboard',
        }}
      />
    </Stack.Navigator>
  );
};

// Admin Drawer Navigator
const AdminDrawerNavigator = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={({ navigation }) => ({
        ...getDrawerScreenOptions(colors),
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            style={{ marginLeft: 16 }}
          >
            <Ionicons name="menu" size={24} color={colors.text} />
          </TouchableOpacity>
        ),
      })}
    >
      <Drawer.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          drawerIcon: createDrawerIcon('grid'),
        }}
      />
      <Drawer.Screen
        name="Students"
        component={StudentsScreen}
        options={{
          drawerIcon: createDrawerIcon('people'),
        }}
      />
      <Drawer.Screen
        name="Payments"
        component={TransactionsScreen}
        options={{
          drawerIcon: createDrawerIcon('card-outline'),
        }}
      />
      <Drawer.Screen
        name="Tests"
        component={TestsStackNavigator}
        options={{
          headerShown: false,
          drawerIcon: createDrawerIcon('document-text'),
        }}
      />
      <Drawer.Screen
        name="Question Bank"
        component={QuestionBankScreen}
        options={{
          drawerIcon: createDrawerIcon('folder-open'),
        }}
      />
      <Drawer.Screen
        name="Results"
        component={ResultsStackNavigator}
        options={{
          headerShown: false,
          drawerIcon: createDrawerIcon('bar-chart'),
        }}
      />
      <Drawer.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          drawerIcon: createDrawerIcon('trophy'),
        }}
      />
      <Drawer.Screen
        name="Announcements"
        component={AnnouncementsScreen}
        options={{
          drawerIcon: createDrawerIcon('megaphone'),
        }}
      />
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          drawerIcon: createDrawerIcon('settings'),
        }}
      />
    </Drawer.Navigator>
  );
};

// Student Drawer Navigator
const StudentDrawerNavigator = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={({ navigation }) => ({
        ...getDrawerScreenOptions(colors),
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            style={{ marginLeft: 16 }}
          >
            <Ionicons name="menu" size={24} color={colors.text} />
          </TouchableOpacity>
        ),
      })}
    >
      <Drawer.Screen
        name="Home"
        component={StudentDashboardScreen}
        options={{
          drawerIcon: createDrawerIcon('home'),
        }}
      />
      <Drawer.Screen
        name="Today's Test"
        component={TodaysTestStackNavigator}
        options={{
          headerShown: false,
          drawerIcon: createDrawerIcon('play-circle'),
        }}
      />
      <Drawer.Screen
        name="Test History"
        component={TestHistoryScreen}
        options={{
          drawerIcon: createDrawerIcon('time'),
        }}
      />
      <Drawer.Screen
        name="Results"
        component={StudentResultsScreen}
        options={{
          drawerIcon: createDrawerIcon('ribbon'),
        }}
      />
      <Drawer.Screen
        name="Leaderboard"
        component={StudentLeaderboardScreen}
        options={{
          drawerIcon: createDrawerIcon('trophy'),
        }}
      />
      <Drawer.Screen
        name="Announcements"
        component={StudentAnnouncementsScreen}
        options={{
          drawerIcon: createDrawerIcon('megaphone'),
        }}
      />
      <Drawer.Screen
        name="Profile"
        component={StudentProfileScreen}
        options={{
          drawerIcon: createDrawerIcon('person'),
        }}
      />
    </Drawer.Navigator>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Show splash while Supabase restores the session from AsyncStorage
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F0F1A' }}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? (
        user?.role === 'admin' ? (
          <AdminDrawerNavigator />
        ) : (
          <StudentDrawerNavigator />
        )
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};

export default AppNavigator;
