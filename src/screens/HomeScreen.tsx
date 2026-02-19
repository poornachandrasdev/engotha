import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { useStore } from '@/store/useStore';
import { PollsService } from '@/services/polls';
import { PollWithResults, VoteResult } from '@/types';
import { analytics } from '@/lib/analytics';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { user, dailyPoll, setDailyPoll, updatePollResults } = useStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [animatingBars, setAnimatingBars] = useState(false);

  // Animation values
  const [barAnimations, setBarAnimations] = useState<Animated.Value[]>([]);

  useEffect(() => {
    loadDailyPoll();
  }, []);

  useEffect(() => {
    if (dailyPoll?.results) {
      const animations = dailyPoll.options.map(() => new Animated.Value(0));
      setBarAnimations(animations);
    }
  }, [dailyPoll?.options]);

  useEffect(() => {
    if (dailyPoll && user) {
      checkIfUserVoted();
    }
  }, [dailyPoll, user]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!dailyPoll) return;

    const subscription = PollsService.subscribeToPollResults(dailyPoll.id, () => {
      // Refresh results when new vote comes in
      refreshResults();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [dailyPoll?.id]);

  const loadDailyPoll = async () => {
    setLoading(true);
    try {
      const poll = await PollsService.getDailySpotlight();
      if (poll) {
        setDailyPoll(poll);
        analytics.track('daily_poll_viewed', { poll_id: poll.id });
      }
    } catch (error) {
      console.error('Load daily poll error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshResults = async () => {
    if (!dailyPoll) return;
    
    try {
      const results = await PollsService.getPollResults(dailyPoll.id);
      updatePollResults(dailyPoll.id, results.results, results.totalVotes);
    } catch (error) {
      console.error('Refresh results error:', error);
    }
  };

  const checkIfUserVoted = async () => {
    if (!dailyPoll || !user) return;

    try {
      const { hasVoted: voted, optionIndex } = await PollsService.hasUserVoted(
        dailyPoll.id,
        user.id
      );
      setHasVoted(voted);
      if (voted && optionIndex !== null) {
        setSelectedOption(optionIndex);
        animateBars();
      }
    } catch (error) {
      console.error('Check if user voted error:', error);
    }
  };

  const handleVote = async (optionIndex: number) => {
    if (!dailyPoll || !user || hasVoted) return;

    setSelectedOption(optionIndex);

    try {
      const success = await PollsService.vote(dailyPoll.id, user.id, optionIndex);
      
      if (success) {
        setHasVoted(true);
        animateBars();
        analytics.track('vote_submitted', {
          poll_id: dailyPoll.id,
          option_index: optionIndex,
          user_id: user.id,
        });
        
        // Refresh results immediately after voting
        await refreshResults();
      }
    } catch (error) {
      console.error('Vote error:', error);
      setSelectedOption(null);
    }
  };

  const animateBars = () => {
    setAnimatingBars(true);
    
    if (!dailyPoll?.results || barAnimations.length === 0) return;

    const animations = dailyPoll.results.map((result, index) => {
      return Animated.timing(barAnimations[index], {
        toValue: result.percentage / 100,
        duration: 800,
        useNativeDriver: false,
      });
    });

    Animated.stagger(100, animations).start(() => {
      setAnimatingBars(false);
    });
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDailyPoll();
  }, []);

  const getPercentage = (optionIndex: number): number => {
    if (!dailyPoll?.results) return 0;
    const result = dailyPoll.results.find((r) => r.option_index === optionIndex);
    return result?.percentage || 0;
  };

  const getVoteCount = (optionIndex: number): number => {
    if (!dailyPoll?.results) return 0;
    const result = dailyPoll.results.find((r) => r.option_index === optionIndex);
    return result?.count || 0;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading today's poll...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!dailyPoll) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No Poll Today</Text>
          <Text style={styles.emptyText}>Check back tomorrow for a new question!</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            style={styles.spotlightBadge}
          >
            <Text style={styles.spotlightText}>✨ Daily Spotlight</Text>
          </LinearGradient>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </View>

        {/* Poll Card */}
        <View style={styles.pollCard}>
          <Text style={styles.question}>{dailyPoll.question}</Text>

          {/* Options */}
          <View style={styles.optionsContainer}>
            {dailyPoll.options.map((option, index) => {
              const percentage = getPercentage(index);
              const voteCount = getVoteCount(index);
              const isSelected = selectedOption === index;
              const showResults = hasVoted;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.optionButton,
                    isSelected && styles.optionButtonSelected,
                    showResults && styles.optionButtonResults,
                  ]}
                  onPress={() => handleVote(index)}
                  disabled={hasVoted}
                  activeOpacity={hasVoted ? 1 : 0.7}
                >
                  {/* Progress Bar Background */}
                  {showResults && barAnimations[index] && (
                    <Animated.View
                      style={[
                        styles.progressBar,
                        {
                          width: barAnimations[index].interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%'],
                          }),
                          backgroundColor: isSelected ? '#6366F1' : '#E0E7FF',
                        },
                      ]}
                    />
                  )}

                  {/* Option Content */}
                  <View style={styles.optionContent}>
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                        showResults && styles.optionTextResults,
                      ]}
                    >
                      {option}
                    </Text>
                    {showResults && (
                      <View style={styles.resultInfo}>
                        <Text style={styles.percentageText}>{percentage}%</Text>
                        <Text style={styles.voteCountText}>({voteCount} votes)</Text>
                      </View>
                    )}
                  </View>

                  {/* Selected Indicator */}
                  {isSelected && (
                    <View style={styles.selectedIndicator}>
                      <Text style={styles.selectedCheckmark}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Total Votes */}
          {hasVoted && (
            <View style={styles.totalVotesContainer}>
              <Text style={styles.totalVotesText}>
                {dailyPoll.total_votes.toLocaleString()} total votes
              </Text>
            </View>
          )}

          {/* Not Voted Hint */}
          {!hasVoted && (
            <View style={styles.voteHintContainer}>
              <Text style={styles.voteHintText}>
                👆 Tap an option to cast your vote!
              </Text>
            </View>
          )}
        </View>

        {/* Streak Card */}
        {user && (
          <View style={styles.streakCard}>
            <View style={styles.streakContent}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <View style={styles.streakTextContainer}>
                <Text style={styles.streakTitle}>Current Streak</Text>
                <Text style={styles.streakCount}>
                  {user.streak_count} {user.streak_count === 1 ? 'day' : 'days'}
                </Text>
              </View>
            </View>
            {hasVoted && (
              <View style={styles.streakCompletedBadge}>
                <Text style={styles.streakCompletedText}>✓ Voted Today</Text>
              </View>
            )}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            New poll every day at 9:00 AM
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
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  header: {
    marginBottom: 24,
  },
  spotlightBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  spotlightText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  pollCard: {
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
  question: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    lineHeight: 32,
    marginBottom: 24,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  optionButtonSelected: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  optionButtonResults: {
    padding: 0,
    backgroundColor: '#F9FAFB',
  },
  progressBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 10,
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    zIndex: 1,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    flex: 1,
  },
  optionTextSelected: {
    color: '#6366F1',
    fontWeight: '600',
  },
  optionTextResults: {
    fontWeight: '600',
  },
  resultInfo: {
    alignItems: 'flex-end',
  },
  percentageText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  voteCountText: {
    fontSize: 12,
    color: '#6B7280',
  },
  selectedIndicator: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  selectedCheckmark: {
    fontSize: 20,
    color: '#6366F1',
    fontWeight: '700',
  },
  totalVotesContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    alignItems: 'center',
  },
  totalVotesText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  voteHintContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    alignItems: 'center',
  },
  voteHintText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '500',
  },
  streakCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 20,
  },
  streakContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  streakTextContainer: {},
  streakTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  streakCount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  streakCompletedBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  streakCompletedText: {
    color: '#059669',
    fontSize: 12,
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
