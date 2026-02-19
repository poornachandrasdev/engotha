# Engotha Setup Guide

This guide will walk you through setting up the Engotha app from scratch.

## Step 1: Clone and Install

```bash
git clone <repository-url>
cd engotha
npm install
```

## Step 2: Supabase Setup

### Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Give it a name (e.g., "engotha")
4. Choose a region close to your users
5. Wait for the project to be created

### Run the Database Schema

1. In your Supabase dashboard, go to the SQL Editor
2. Click "New Query"
3. Copy the contents of `supabase/schema.sql` from this repo
4. Paste it into the SQL Editor
5. Click "Run"

### Get Your API Keys

1. Go to Project Settings > API
2. Copy the "Project URL"
3. Copy the "anon" public API key

## Step 3: Configure App Credentials

### Option A: Using app.json (Recommended for Expo)

Edit `app.json` and replace the placeholder values:

```json
{
  "extra": {
    "supabaseUrl": "https://your-actual-project.supabase.co",
    "supabaseAnonKey": "your-actual-anon-key",
    "oneSignalAppId": "your-onesignal-app-id",
    "mixpanelToken": "your-mixpanel-token"
  }
}
```

### Option B: Using Environment Variables

Create a `.env` file in the root:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-actual-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-actual-anon-key
EXPO_PUBLIC_ONESIGNAL_APP_ID=your-onesignal-app-id
EXPO_PUBLIC_MIXPANEL_TOKEN=your-mixpanel-token
```

## Step 4: Configure Authentication (Magic Links)

### Set up Email Template

1. In Supabase, go to Authentication > Email Templates
2. Click on "Magic Link" template
3. Update the template to include your app redirect:

```html
<h2>Magic Link</h2>
<p>Click the button below to sign in to Engotha:</p>
<a href="{{ .SiteURL }}/auth/v1/verify?token={{ .TokenHash }}&type=magiclink&redirect_to=engotha://auth/callback">
  Sign In
</a>
```

### Configure Site URL

1. Go to Authentication > URL Configuration
2. Set Site URL to your production URL (for web)
3. Add `engotha://auth/callback` to Redirect URLs

## Step 5: OneSignal Setup (Push Notifications) - Optional

1. Create account at [onesignal.com](https://onesignal.com)
2. Create a new app
3. Choose "Mobile Push Notifications"
4. Select Expo as the framework
5. Copy your App ID
6. Add it to `app.json` or `.env`

### Configure OneSignal in Supabase (for scheduled notifications)

You'll need to set up a serverless function or cron job to send daily notifications. This can be done with:
- Supabase Edge Functions
- Vercel/Netlify serverless functions
- A simple cron job service

## Step 6: Mixpanel Setup (Analytics) - Optional

1. Create account at [mixpanel.com](https://mixpanel.com)
2. Create a new project
3. Go to Project Settings
4. Copy your Project Token
5. Add it to `app.json` or `.env`

## Step 7: Run the App

### Start the development server:

```bash
npm start
```

### Run on iOS Simulator:

```bash
npm run ios
```

### Run on Android Emulator:

```bash
npm run android
```

### Run on Physical Device:

1. Install Expo Go app from App Store/Play Store
2. Scan the QR code shown in the terminal

## Step 8: Create Your First Daily Poll

To test the app, you need to create a poll and set it as the daily spotlight.

### Option A: Using SQL Editor

```sql
-- Insert a test poll
INSERT INTO polls (question, options, is_daily_spotlight, spotlight_date, created_by)
VALUES (
    'What is the best programming language?',
    ARRAY['JavaScript', 'Python', 'TypeScript', 'Rust'],
    true,
    CURRENT_DATE,
    NULL
);
```

### Option B: Using Supabase Table Editor

1. Go to Table Editor > polls
2. Click "Insert Row"
3. Fill in the fields:
   - question: "Your question here"
   - options: ["Option 1", "Option 2", "Option 3"]
   - is_daily_spotlight: true
   - spotlight_date: (today's date)
4. Click Save

## Step 9: Testing

1. Open the app
2. Enter your email on the onboarding screen
3. Check your email and click the magic link
4. You should be automatically signed in
5. View the daily poll and cast a vote
6. Check your profile to see your streak
7. Try submitting a topic

## Troubleshooting

### "Invalid API key" Error
- Double-check your Supabase URL and Anon Key in `app.json`

### Magic Link Not Working
- Check spam/junk folders
- Verify email template is configured correctly
- Ensure redirect URL is set properly

### Real-time Updates Not Working
- Check that Realtime is enabled in Supabase (Database > Replication)
- Ensure `votes` table is in the publication

### Push Notifications Not Working
- Check OneSignal App ID is correct
- Verify device has granted notification permissions
- For iOS, ensure you have a valid push certificate

## Production Deployment

### Build for Production

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure project
eas build:configure

# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

### App Store / Play Store Submission

1. Create developer accounts:
   - Apple Developer Program ($99/year)
   - Google Play Developer ($25 one-time)

2. Follow submission guidelines for each platform

3. Prepare assets:
   - Screenshots
   - App description
   - Privacy policy
   - App icon

## Next Steps

- Set up a daily cron job to rotate the daily spotlight poll
- Configure email templates for a branded experience
- Add more topics for variety
- Monitor analytics to understand user behavior
- Collect feedback and iterate!

## Support

If you encounter issues:
1. Check the README.md
2. Review Supabase documentation
3. Check Expo documentation
4. Open an issue on GitHub
