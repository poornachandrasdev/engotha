import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { useStore } from '@/store/useStore';
import { AuthService } from '@/services/auth';
import { TopicsService } from '@/services/topics';
import { notifications } from '@/lib/notifications';
import { analytics } from '@/lib/analytics';
import { TopicSubmission } from '@/types';

export default function ProfileScreen() {
  const { user, setUser, setIsAuthenticated } = useStore();
  const [submissions, setSubmissions] = useState<TopicSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    if (user) {
      loadUserSubmissions();
      checkNotificationStatus();
    }
  }, [user]);

  const loadUserSubmissions = async () => {
    if (!user) return;
    try {
      const userSubmissions = await TopicsService.getUserSubmissions(user.id);
      setSubmissions(userSubmissions);
    } catch (error) {
      console.error('Load submissions error:', error);
    }
  };

  const checkNotificationStatus = async () => {
    const hasPermission = await notifications.getPermissionStatus();
    setNotificationsEnabled(hasPermission);
  };

  const handleEnableNotifications = async () => {
    try {
      const granted = await notifications.requestPermission();
      setNotificationsEnabled(granted);
      
      if (granted) {
        analytics.track('notifications_enabled');
        Alert.alert('Success', 'You\'ll receive daily poll notifications!');
      } else {
        Alert.alert('Notifications Disabled', 'Please enable notifications in your device settings.');
      }
    } catch (error) {
      console.error('Enable notifications error:', error);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const { success, error } = await AuthService.signOut();
              if (success) {
                setUser(null);
                setIsAuthenticated(false);
              } else {
                Alert.alert('Error', error || 'Failed to sign out');
              }
            } catch (error) {
              console.error('Sign out error:', error);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const getStreakStatus = () => {
    if (!user?.streak_count) return { text: 'Start your streak today!', emoji: '🌟' };
    if (user.streak_count < 7) return { text: 'Keep it going!', emoji: '🔥' };
    if (user.streak_count < 30) return { text: 'You\'re on fire!', emoji: '🚀' };
    return { text: 'Legendary voter!', emoji: '👑' };
  };

  const streakStatus = getStreakStatus();

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* User Card */}
        <View style={styles.userCard}>
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            style={styles.avatarContainer}
          >
            <Text style={styles.avatarText}>
              {user.username.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
          <Text style={styles.username}>@{user.username}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>

        {/* Streak Card */}
        <View style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <Text style={styles.streakEmoji}>{streakStatus.emoji}</Text>
            <View style={styles.streakInfo}>
              <Text style={styles.streakTitle}>Voting Streak</Text>
              <Text style={styles.streakStatus}>{streakStatus.text}</Text>
            </View>
          </View>
          <View style={styles.streakCountContainer}>
            <Text style={styles.streakNumber}>{user.streak_count}</Text>
            <Text style={styles.streakLabel}>
              {user.streak_count === 1 ? 'day' : 'days'}
            </Text>
          </View>
          
          {/* Streak Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${Math.min((user.streak_count / 30) * 100, 100)}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {user.streak_count >= 30 ? 'Max streak reached!' : `${30 - user.streak_count} days to 30-day milestone`}
            </Text>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{submissions.length}</Text>
            <Text style={styles.statLabel}>Topics Submitted</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {submissions.filter((s) => s.status === 'approved').length}
            </Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>

        {/* Notifications Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>🔔</Text>
            <Text style={styles.cardTitle}>Notifications</Text>
          </View>
          <Text style={styles.cardDescription}>
            Get notified when the daily poll is live at 9:00 AM
          </Text>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              notificationsEnabled && styles.toggleButtonActive,
            ]}
            onPress={handleEnableNotifications}
          >
            <Text
              style={[
                styles.toggleButtonText,
                notificationsEnabled && styles.toggleButtonTextActive,
              ]}
            >
              {notificationsEnabled ? 'Notifications Enabled' : 'Enable Notifications'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Submissions */}
        {submissions.length > 0 && (
          <View style={styles.submissionsCard}>
            <Text style={styles.submissionsTitle}>Recent Submissions</Text>
            {submissions.slice(0, 3).map((submission) => (
              <View key={submission.id} style={styles.submissionItem}>
                <Text style={styles.submissionQuestion} numberOfLines={1}>
                  {submission.question}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    submission.status === 'approved' && styles.statusApproved,
                    submission.status === 'pending' && styles.statusPending,
                    submission.status === 'rejected' && styles.statusRejected,
                  ]}
                >
                  <Text style={styles.statusText}>
                    {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Sign Out Button */}
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#EF4444" />
          ) : (
            <Text style={styles.signOutText}>Sign Out</Text>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Engotha v1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  username: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#6B7280',
  },
  streakCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  streakEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  streakInfo: {
    flex: 1,
  },
  streakTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  streakStatus: {
    fontSize: 14,
    color: '#6B7280',
  },
  streakCountContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  streakNumber: {
    fontSize: 56,
    fontWeight: '700',
    color: '#6366F1',
  },
  streakLabel: {
    fontSize: 16,
    color: '#6B7280',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#6366F1',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  cardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  toggleButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#D1FAE5',
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  toggleButtonTextActive: {
    color: '#059669',
  },
  submissionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  submissionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  submissionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  submissionQuestion: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusApproved: {
    backgroundColor: '#D1FAE5',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusRejected: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  signOutButton: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  signOutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});
