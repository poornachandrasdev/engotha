export interface User {
  id: string;
  email: string;
  username: string;
  streak_count: number;
  last_vote_date: string | null;
  created_at: string;
}

export interface Poll {
  id: string;
  question: string;
  options: string[];
  is_daily_spotlight: boolean;
  spotlight_date: string | null;
  created_at: string;
  created_by: string | null;
  total_votes: number;
}

export interface Vote {
  id: string;
  poll_id: string;
  user_id: string;
  option_index: number;
  created_at: string;
}

export interface TopicSubmission {
  id: string;
  question: string;
  options: string[];
  submitted_by: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface VoteResult {
  option_index: number;
  count: number;
  percentage: number;
}

export interface PollWithResults extends Poll {
  results: VoteResult[];
  hasVoted: boolean;
  userVoteIndex: number | null;
}
