# Engotha - Daily Polling App MVP

A high-engagement social utility where users voice their opinions on trending, silly, or serious topics, building a daily habit through community-sourced curiosity.

## Core Features

### ✅ The Daily Spotlight
- One featured poll every 24 hours, pinned to the top
- Updates automatically at 9:00 AM daily
- Real-time vote counting

### ✅ User Submission Engine
- Simple "Suggest a Topic" form
- Submit questions with multiple options (2-6)
- Review status tracking (pending/approved/rejected)

### ✅ One-Tap Voting
- Multiple-choice voting interface
- Vote once per poll per user
- Friction-free participation

### ✅ Instant Visual Results
- Real-time percentage bars
- Vote counts per option
- Animated results after voting

### ✅ Basic Gamification
- "Current Streak" counter on profile
- Tracks consecutive days of voting
- Visual progress toward milestones

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React Native with Expo |
| Backend | Supabase (PostgreSQL + Auth + Realtime) |
| Push Notifications | OneSignal |
| Analytics | Mixpanel |
| State Management | Zustand |

## Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Supabase account
- OneSignal account (optional)
- Mixpanel account (optional)

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up Supabase**
   - Create a new project at [supabase.com](https://supabase.com)
   - Run the SQL schema from `supabase/schema.sql` in the SQL Editor
   - Get your Project URL and Anon Key from Settings > API

3. **Configure environment variables**
   
   Update `app.json` with your credentials:
   ```json
   {
     "extra": {
       "supabaseUrl": "https://your-project.supabase.co",
       "supabaseAnonKey": "your-anon-key",
       "oneSignalAppId": "your-onesignal-app-id",
       "mixpanelToken": "your-mixpanel-token"
     }
   }
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on device/simulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app for physical device

## Project Structure

```
engotha/
├── App.tsx                    # App entry point
├── app.json                   # Expo configuration
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
├── supabase/
│   └── schema.sql             # Database schema
├── src/
│   ├── navigation/
│   │   └── AppNavigator.tsx   # Navigation setup
│   ├── screens/
│   │   ├── HomeScreen.tsx     # Daily poll voting
│   │   ├── OnboardingScreen.tsx # Magic link auth
│   │   ├── ProfileScreen.tsx  # User profile & streak
│   │   └── SubmitTopicScreen.tsx # Topic submission
│   ├── services/
│   │   ├── auth.ts            # Authentication service
│   │   ├── polls.ts           # Polls & voting service
│   │   └── topics.ts          # Topic submission service
│   ├── store/
│   │   └── useStore.ts        # Zustand state management
│   ├── lib/
│   │   ├── supabase.ts        # Supabase client
│   │   ├── analytics.ts       # Mixpanel analytics
│   │   └── notifications.ts   # OneSignal notifications
│   └── types/
│       └── index.ts           # TypeScript types
└── assets/                    # App icons and images
```

## User Flow

1. **Onboarding**
   - Enter email address
   - Receive magic link via email
   - Click link to authenticate

2. **The Vote**
   - Open app to see daily poll
   - Tap an option to vote
   - View results immediately

3. **The Reveal**
   - See percentage breakdown
   - Check current voting streak
   - View total vote count

4. **The Contribution** (Optional)
   - Go to "Suggest" tab
   - Submit question with options
   - Track submission status

## Key Features Implementation

### Magic Link Authentication
- Passwordless auth via Supabase Auth
- Email OTP with customizable redirect
- Automatic session persistence

### Real-time Results
- Supabase Realtime subscriptions
- Live vote count updates
- Animated progress bars

### Streak Tracking
- Automatic streak calculation on vote
- Resets if missed a day
- Visual progress indicator

### Push Notifications
- Daily poll reminder at 9:00 AM
- OneSignal integration
- User preference toggle

## Database Schema

### Tables
- **users**: Extended user profiles with streak tracking
- **polls**: Poll questions with options
- **votes**: User votes with unique constraint
- **topic_submissions**: User-submitted topics for review

### Key Functions
- `update_user_streak()`: Updates voting streak
- `get_poll_results()`: Calculates vote percentages
- `set_daily_spotlight()`: Sets daily featured poll

## Analytics Events Tracked

- `app_open`: App opened
- `daily_poll_viewed`: User viewed daily poll
- `vote_submitted`: User cast a vote
- `topic_submitted`: User submitted a topic
- `notifications_enabled`: User enabled notifications
- `user_signed_in`: User authenticated
- `streak_updated`: User's streak changed

## Building for Production

### iOS
```bash
expo build:ios
```

### Android
```bash
expo build:android
```

Or use EAS Build:
```bash
eas build --platform ios
eas build --platform android
```

## Success Metrics (KPIs)

- **Daily Active Users (DAU)**: Percentage of users voting daily
- **Poll Completion Rate**: Users who open vs. users who vote
- **Submission Volume**: Topics suggested per week

## Future Enhancements (V2.0)

- [ ] Comment sections
- [ ] Direct messaging
- [ ] Demographic filtering
- [ ] Sponsored polls (monetization)
- [ ] Leaderboards
- [ ] Social sharing

## License

MIT License - feel free to use this as a starting point for your own projects!

## Support

For issues and feature requests, please open an issue on GitHub.
