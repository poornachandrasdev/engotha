import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Poll, PollWithResults, TopicSubmission } from '@/types';

interface AppState {
  // User state
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setIsAuthenticated: (value: boolean) => void;

  // Polls state
  dailyPoll: PollWithResults | null;
  polls: Poll[];
  setDailyPoll: (poll: PollWithResults | null) => void;
  setPolls: (polls: Poll[]) => void;
  updatePollResults: (pollId: string, results: PollWithResults['results'], totalVotes: number) => void;

  // Topic submissions
  submissions: TopicSubmission[];
  setSubmissions: (submissions: TopicSubmission[]) => void;
  addSubmission: (submission: TopicSubmission) => void;

  // UI state
  isLoading: boolean;
  setIsLoading: (value: boolean) => void;

  // Streak
  refreshStreak: () => Promise<void>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // User state
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user }),
      setIsAuthenticated: (isAuthenticated) => set({ isAuthenticated }),

      // Polls state
      dailyPoll: null,
      polls: [],
      setDailyPoll: (dailyPoll) => set({ dailyPoll }),
      setPolls: (polls) => set({ polls }),
      updatePollResults: (pollId, results, totalVotes) => {
        const { dailyPoll } = get();
        if (dailyPoll && dailyPoll.id === pollId) {
          set({
            dailyPoll: {
              ...dailyPoll,
              results,
              total_votes: totalVotes,
            },
          });
        }
      },

      // Topic submissions
      submissions: [],
      setSubmissions: (submissions) => set({ submissions }),
      addSubmission: (submission) =>
        set((state) => ({
          submissions: [submission, ...state.submissions],
        })),

      // UI state
      isLoading: false,
      setIsLoading: (isLoading) => set({ isLoading }),

      // Streak refresh
      refreshStreak: async () => {
        // This will be implemented with Supabase
        const { user } = get();
        if (!user) return;
        // Fetch latest user data including streak
      },
    }),
    {
      name: 'engotha-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
