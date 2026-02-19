import { supabase } from '@/lib/supabase';
import { User } from '@/types';
import { analytics } from '@/lib/analytics';
import { notifications } from '@/lib/notifications';

export class AuthService {
  static async signInWithEmail(email: string) {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: 'engotha://auth/callback',
        },
      });

      if (error) throw error;

      analytics.track('magic_link_sent', { email });
      return { success: true, error: null };
    } catch (error: any) {
      console.error('Sign in error:', error);
      analytics.track('magic_link_error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  static async verifySession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) throw error;

      if (session?.user) {
        const user = await this.getUserProfile(session.user.id);
        if (user) {
          notifications.setExternalUserId(user.id);
          analytics.identify(user.id, { email: user.email, username: user.username });
          analytics.track('session_restored');
        }
        return { user, session, error: null };
      }

      return { user: null, session: null, error: null };
    } catch (error: any) {
      console.error('Verify session error:', error);
      return { user: null, session: null, error: error.message };
    }
  }

  static async getUserProfile(userId: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Get user profile error:', error);
      return null;
    }
  }

  static async createUserProfile(userId: string, email: string, username: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert({
          id: userId,
          email,
          username,
          streak_count: 0,
          last_vote_date: null,
        })
        .select()
        .single();

      if (error) throw error;

      analytics.track('user_created', { user_id: userId, username });
      notifications.setExternalUserId(userId);
      return data;
    } catch (error) {
      console.error('Create user profile error:', error);
      return null;
    }
  }

  static async updateUsername(userId: string, username: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('users')
        .update({ username })
        .eq('id', userId);

      if (error) throw error;

      analytics.track('username_updated', { user_id: userId, username });
      return true;
    } catch (error) {
      console.error('Update username error:', error);
      return false;
    }
  }

  static async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      notifications.logout();
      analytics.track('user_signed_out');
      return { success: true, error: null };
    } catch (error: any) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message };
    }
  }

  static onAuthStateChange(callback: (user: User | null) => void) {
    return supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        let user = await this.getUserProfile(session.user.id);
        
        if (!user) {
          // Create new user profile
          const username = session.user.email?.split('@')[0] || 'user';
          user = await this.createUserProfile(session.user.id, session.user.email!, username);
        }

        callback(user);
        analytics.track('user_signed_in', { user_id: session.user.id });
      } else if (event === 'SIGNED_OUT') {
        callback(null);
      }
    });
  }
}
