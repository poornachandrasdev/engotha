import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator } from 'react-native';

import { useStore } from '@/store/useStore';
import { AuthService } from '@/services/auth';
import { notifications } from '@/lib/notifications';
import { analytics } from '@/lib/analytics';

// Screens
import HomeScreen from '@/screens/HomeScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import SubmitTopicScreen from '@/screens/SubmitTopicScreen';
import OnboardingScreen from '@/screens/OnboardingScreen';

// Types
export type RootStackParamList = {
  Main: undefined;
  Onboarding: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Submit: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingTop: 8,
          paddingBottom: 8,
          height: 80,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Vote',
          tabBarIcon: ({ color, size }) => (
            <View style={{ width: size, height: size, backgroundColor: color, borderRadius: size / 2 }} />
          ),
        }}
      />
      <Tab.Screen
        name="Submit"
        component={SubmitTopicScreen}
        options={{
          tabBarLabel: 'Suggest',
          tabBarIcon: ({ color, size }) => (
            <View style={{ width: size, height: size, backgroundColor: color, borderRadius: size / 2 }} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <View style={{ width: size, height: size, backgroundColor: color, borderRadius: size / 2 }} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, setIsAuthenticated, setUser } = useStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize notifications
    notifications.initialize();

    // Check for existing session
    checkSession();

    // Listen for auth state changes
    const { data: authListener } = AuthService.onAuthStateChange((user) => {
      setUser(user);
      setIsAuthenticated(!!user);
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    try {
      const { user, error } = await AuthService.verifySession();
      
      if (error) {
        console.error('Session verification error:', error);
      }

      setUser(user);
      setIsAuthenticated(!!user);
      
      if (user) {
        analytics.track('app_open', { user_id: user.id });
      }
    } catch (error) {
      console.error('Check session error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
