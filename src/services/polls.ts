import { supabase } from '@/lib/supabase';
import { Poll, PollWithResults, VoteResult } from '@/types';
import { analytics } from '@/lib/analytics';
import { format, startOfDay, endOfDay } from 'date-fns';

export class PollsService {
  static async getDailySpotlight(): Promise<PollWithResults | null> {
    try {
      const today = new Date();
      const start = startOfDay(today);
      const end = endOfDay(today);

      const { data: poll, error } = await supabase
        .from('polls')
        .select('*')
        .eq('is_daily_spotlight', true)
        .gte('spotlight_date', start.toISOString())
        .lte('spotlight_date', end.toISOString())
        .single();

      if (error) throw error;
      if (!poll) return null;

      // Get vote results
      const results = await this.getPollResults(poll.id);
      
      return {
        ...poll,
        results: results.results,
        total_votes: results.totalVotes,
        hasVoted: false,
        userVoteIndex: null,
      };
    } catch (error) {
      console.error('Get daily spotlight error:', error);
      return null;
    }
  }

  static async getPollResults(pollId: string): Promise<{ results: VoteResult[]; totalVotes: number }> {
    try {
      const { data: votes, error } = await supabase
        .from('votes')
        .select('option_index')
        .eq('poll_id', pollId);

      if (error) throw error;

      const totalVotes = votes?.length || 0;
      const optionCounts: { [key: number]: number } = {};

      votes?.forEach((vote) => {
        optionCounts[vote.option_index] = (optionCounts[vote.option_index] || 0) + 1;
      });

      const results: VoteResult[] = Object.entries(optionCounts).map(([optionIndex, count]) => ({
        option_index: parseInt(optionIndex),
        count,
        percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
      }));

      return { results, totalVotes };
    } catch (error) {
      console.error('Get poll results error:', error);
      return { results: [], totalVotes: 0 };
    }
  }

  static async hasUserVoted(pollId: string, userId: string): Promise<{ hasVoted: boolean; optionIndex: number | null }> {
    try {
      const { data, error } = await supabase
        .from('votes')
        .select('option_index')
        .eq('poll_id', pollId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned

      return {
        hasVoted: !!data,
        optionIndex: data?.option_index ?? null,
      };
    } catch (error) {
      console.error('Check user voted error:', error);
      return { hasVoted: false, optionIndex: null };
    }
  }

  static async vote(pollId: string, userId: string, optionIndex: number): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: pollId,
          user_id: userId,
          option_index: optionIndex,
        });

      if (error) throw error;

      // Update user's streak
      await this.updateUserStreak(userId);

      analytics.track('vote_cast', { poll_id: pollId, option_index: optionIndex });
      return true;
    } catch (error) {
      console.error('Vote error:', error);
      return false;
    }
  }

  static async updateUserStreak(userId: string): Promise<void> {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('streak_count, last_vote_date')
        .eq('id', userId)
        .single();

      if (userError) throw userError;

      let newStreak = 1;
      
      if (user.last_vote_date) {
        const lastVote = new Date(user.last_vote_date);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const lastVoteDate = format(lastVote, 'yyyy-MM-dd');
        const yesterdayDate = format(yesterday, 'yyyy-MM-dd');
        const todayDate = format(new Date(), 'yyyy-MM-dd');

        if (lastVoteDate === todayDate) {
          // Already voted today, don't update
          return;
        } else if (lastVoteDate === yesterdayDate) {
          // Voted yesterday, increment streak
          newStreak = (user.streak_count || 0) + 1;
        }
        // If last vote was before yesterday, reset to 1
      }

      const { error } = await supabase
        .from('users')
        .update({
          streak_count: newStreak,
          last_vote_date: today,
        })
        .eq('id', userId);

      if (error) throw error;

      analytics.track('streak_updated', { user_id: userId, streak: newStreak });
    } catch (error) {
      console.error('Update streak error:', error);
    }
  }

  static async getRecentPolls(limit: number = 10): Promise<Poll[]> {
    try {
      const { data, error } = await supabase
        .from('polls')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Get recent polls error:', error);
      return [];
    }
  }

  static subscribeToPollResults(pollId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`poll-${pollId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'votes',
          filter: `poll_id=eq.${pollId}`,
        },
        callback
      )
      .subscribe();
  }
}
