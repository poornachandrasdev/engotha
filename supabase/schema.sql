-- Engotha Database Schema
-- Run this in your Supabase SQL Editor to set up the database

-- Enable RLS
alter table if exists public.users enable row level security;
alter table if exists public.polls enable row level security;
alter table if exists public.votes enable row level security;
alter table if exists public.topic_submissions enable row level security;

-- Users table (extends auth.users)
create table if not exists public.users (
    id uuid references auth.users on delete cascade primary key,
    email text not null,
    username text not null unique,
    streak_count integer default 0,
    last_vote_date date,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Polls table
create table if not exists public.polls (
    id uuid default gen_random_uuid() primary key,
    question text not null,
    options text[] not null,
    is_daily_spotlight boolean default false,
    spotlight_date date,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    created_by uuid references public.users(id) on delete set null
);

-- Votes table
create table if not exists public.votes (
    id uuid default gen_random_uuid() primary key,
    poll_id uuid references public.polls(id) on delete cascade not null,
    user_id uuid references public.users(id) on delete cascade not null,
    option_index integer not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(poll_id, user_id)
);

-- Topic submissions table
create table if not exists public.topic_submissions (
    id uuid default gen_random_uuid() primary key,
    question text not null,
    options text[] not null,
    submitted_by uuid references public.users(id) on delete set null,
    status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies

-- Users policies
create policy "Users can view their own profile"
    on public.users for select
    using (auth.uid() = id);

create policy "Users can update their own profile"
    on public.users for update
    using (auth.uid() = id);

create policy "Allow insert on signup"
    on public.users for insert
    with check (auth.uid() = id);

-- Polls policies
create policy "Polls are viewable by everyone"
    on public.polls for select
    to authenticated, anon
    using (true);

-- Votes policies
create policy "Users can view their own votes"
    on public.votes for select
    using (auth.uid() = user_id);

create policy "Users can create their own votes"
    on public.votes for insert
    with check (auth.uid() = user_id);

-- Topic submissions policies
create policy "Users can view their own submissions"
    on public.topic_submissions for select
    using (auth.uid() = submitted_by);

create policy "Users can create submissions"
    on public.topic_submissions for insert
    with check (auth.uid() = submitted_by);

-- Functions

-- Function to update user's streak
CREATE OR REPLACE FUNCTION update_user_streak(user_uuid uuid)
RETURNS void AS $$
DECLARE
    today_date date := CURRENT_DATE;
    user_record record;
    new_streak integer := 1;
BEGIN
    SELECT streak_count, last_vote_date INTO user_record
    FROM public.users
    WHERE id = user_uuid;
    
    IF user_record.last_vote_date IS NOT NULL THEN
        IF user_record.last_vote_date = today_date THEN
            -- Already voted today
            RETURN;
        ELSIF user_record.last_vote_date = today_date - INTERVAL '1 day' THEN
            -- Voted yesterday, increment streak
            new_streak := COALESCE(user_record.streak_count, 0) + 1;
        END IF;
        -- If last vote was before yesterday, reset to 1
    END IF;
    
    UPDATE public.users
    SET streak_count = new_streak,
        last_vote_date = today_date
    WHERE id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to get poll results
CREATE OR REPLACE FUNCTION get_poll_results(poll_uuid uuid)
RETURNS TABLE (
    option_index integer,
    count bigint,
    percentage numeric
) AS $$
DECLARE
    total_votes bigint;
BEGIN
    SELECT COUNT(*) INTO total_votes
    FROM public.votes
    WHERE poll_id = poll_uuid;
    
    RETURN QUERY
    SELECT 
        v.option_index,
        COUNT(*) as count,
        CASE 
            WHEN total_votes > 0 THEN ROUND((COUNT(*)::numeric / total_votes) * 100, 1)
            ELSE 0
        END as percentage
    FROM public.votes v
    WHERE v.poll_id = poll_uuid
    GROUP BY v.option_index
    ORDER BY v.option_index;
END;
$$ LANGUAGE plpgsql;

-- Function to set daily spotlight poll (admin use)
CREATE OR REPLACE FUNCTION set_daily_spotlight(poll_uuid uuid, spotlight_date date)
RETURNS void AS $$
BEGIN
    -- Clear previous spotlight for this date
    UPDATE public.polls
    SET is_daily_spotlight = false
    WHERE spotlight_date = set_daily_spotlight.spotlight_date;
    
    -- Set new spotlight
    UPDATE public.polls
    SET is_daily_spotlight = true,
        spotlight_date = set_daily_spotlight.spotlight_date
    WHERE id = poll_uuid;
END;
$$ LANGUAGE plpgsql;

-- Indexes for performance
create index if not exists idx_polls_spotlight on public.polls(is_daily_spotlight, spotlight_date);
create index if not exists idx_votes_poll on public.votes(poll_id);
create index if not exists idx_votes_user on public.votes(user_id);
create index if not exists idx_topic_submissions_user on public.topic_submissions(submitted_by);
create index if not exists idx_topic_submissions_status on public.topic_submissions(status);

-- Enable Realtime for votes
alter publication supabase_realtime add table public.votes;
