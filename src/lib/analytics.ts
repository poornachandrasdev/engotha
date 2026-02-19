import Constants from 'expo-constants';

const mixpanelToken = Constants.expoConfig?.extra?.mixpanelToken || process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;

class Analytics {
  private static instance: Analytics;
  private enabled: boolean = false;

  private constructor() {
    this.enabled = !!mixpanelToken;
  }

  static getInstance(): Analytics {
    if (!Analytics.instance) {
      Analytics.instance = new Analytics();
    }
    return Analytics.instance;
  }

  async track(event: string, properties?: Record<string, any>) {
    if (!this.enabled) {
      console.log(`[Analytics] ${event}`, properties);
      return;
    }

    try {
      await fetch('https://api.mixpanel.com/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          data: btoa(JSON.stringify({
            event,
            properties: {
              token: mixpanelToken,
              time: Date.now(),
              ...properties,
            },
          })),
        }).toString(),
      });
    } catch (error) {
      console.error('Analytics track error:', error);
    }
  }

  async identify(userId: string, properties?: Record<string, any>) {
    if (!this.enabled) {
      console.log(`[Analytics] Identify: ${userId}`, properties);
      return;
    }

    try {
      await fetch('https://api.mixpanel.com/engage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          data: btoa(JSON.stringify({
            $distinct_id: userId,
            $set: properties,
          })),
        }).toString(),
      });
    } catch (error) {
      console.error('Analytics identify error:', error);
    }
  }
}

export const analytics = Analytics.getInstance();
