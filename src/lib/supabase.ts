import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not configured. Please set them in app.json or environment variables.');
}

export const supabase = createClient(
  supabaseUrl || '',
  supabaseAnonKey || '',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          streak_count: number;
          last_vote_date: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          username: string;
          streak_count?: number;
          last_vote_date?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          username?: string;
          streak_count?: number;
          last_vote_date?: string | null;
          created_at?: string;
        };
      };
      polls: {
        Row: {
          id: string;
          question: string;
          options: string[];
          is_daily_spotlight: boolean;
          spotlight_date: string | null;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          question: string;
          options: string[];
          is_daily_spotlight?: boolean;
          spotlight_date?: string | null;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          question?: string;
          options?: string[];
          is_daily_spotlight?: boolean;
          spotlight_date?: string | null;
          created_at?: string;
          created_by?: string | null;
        };
      };
      votes: {
        Row: {
          id: string;
          poll_id: string;
          user_id: string;
          option_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          poll_id: string;
          user_id: string;
          option_index: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          poll_id?: string;
          user_id?: string;
          option_index?: number;
          created_at?: string;
        };
      };
      topic_submissions: {
        Row: {
          id: string;
          question: string;
          options: string[];
          submitted_by: string | null;
          status: 'pending' | 'approved' | 'rejected';
          created_at: string;
        };
        Insert: {
          id?: string;
          question: string;
          options: string[];
          submitted_by?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          created_at?: string;
        };
        Update: {
          id?: string;
          question?: string;
          options?: string[];
          submitted_by?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          created_at?: string;
        };
      };
    };
  };
};
