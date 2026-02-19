import { supabase } from '@/lib/supabase';
import { TopicSubmission } from '@/types';
import { analytics } from '@/lib/analytics';

export class TopicsService {
  static async submitTopic(
    question: string,
    options: string[],
    userId?: string
  ): Promise<{ success: boolean; submission?: TopicSubmission; error?: string }> {
    try {
      // Validate inputs
      if (!question.trim()) {
        return { success: false, error: 'Question is required' };
      }
      if (options.length < 2) {
        return { success: false, error: 'At least 2 options are required' };
      }
      if (options.some((opt) => !opt.trim())) {
        return { success: false, error: 'All options must have text' };
      }

      const { data, error } = await supabase
        .from('topic_submissions')
        .insert({
          question: question.trim(),
          options: options.map((opt) => opt.trim()),
          submitted_by: userId || null,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      analytics.track('topic_submitted', {
        submission_id: data.id,
        user_id: userId,
        question_length: question.length,
        options_count: options.length,
      });

      return { success: true, submission: data };
    } catch (error: any) {
      console.error('Submit topic error:', error);
      analytics.track('topic_submission_error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  static async getUserSubmissions(userId: string): Promise<TopicSubmission[]> {
    try {
      const { data, error } = await supabase
        .from('topic_submissions')
        .select('*')
        .eq('submitted_by', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Get user submissions error:', error);
      return [];
    }
  }

  static async getSubmissionStats(): Promise<{ total: number; approved: number; pending: number }> {
    try {
      const { data, error } = await supabase
        .from('topic_submissions')
        .select('status');

      if (error) throw error;

      const total = data?.length || 0;
      const approved = data?.filter((s) => s.status === 'approved').length || 0;
      const pending = data?.filter((s) => s.status === 'pending').length || 0;

      return { total, approved, pending };
    } catch (error) {
      console.error('Get submission stats error:', error);
      return { total: 0, approved: 0, pending: 0 };
    }
  }
}
