import OneSignal from 'expo-onesignal';
import Constants from 'expo-constants';

const oneSignalAppId = Constants.expoConfig?.extra?.oneSignalAppId || process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;

class Notifications {
  private static instance: Notifications;
  private initialized: boolean = false;

  private constructor() {}

  static getInstance(): Notifications {
    if (!Notifications.instance) {
      Notifications.instance = new Notifications();
    }
    return Notifications.instance;
  }

  initialize() {
    if (this.initialized || !oneSignalAppId) {
      console.warn('OneSignal not configured. Please set oneSignalAppId in app.json or environment variables.');
      return;
    }

    try {
      OneSignal.initialize(oneSignalAppId);
      this.initialized = true;
      console.log('OneSignal initialized successfully');
    } catch (error) {
      console.error('OneSignal initialization error:', error);
    }
  }

  async requestPermission(): Promise<boolean> {
    if (!this.initialized) {
      console.warn('OneSignal not initialized');
      return false;
    }

    try {
      const permission = await OneSignal.Notifications.requestPermission(true);
      return permission;
    } catch (error) {
      console.error('OneSignal permission error:', error);
      return false;
    }
  }

  async getPermissionStatus(): Promise<boolean> {
    if (!this.initialized) {
      return false;
    }

    try {
      const hasPermission = await OneSignal.Notifications.hasPermission();
      return hasPermission;
    } catch (error) {
      console.error('OneSignal permission check error:', error);
      return false;
    }
  }

  async setExternalUserId(userId: string) {
    if (!this.initialized) {
      console.warn('OneSignal not initialized');
      return;
    }

    try {
      OneSignal.login(userId);
    } catch (error) {
      console.error('OneSignal setExternalUserId error:', error);
    }
  }

  async logout() {
    if (!this.initialized) {
      return;
    }

    try {
      OneSignal.logout();
    } catch (error) {
      console.error('OneSignal logout error:', error);
    }
  }

  // Schedule daily notification (this would typically be done server-side)
  async scheduleDailyPollNotification(hour: number = 9, minute: number = 0) {
    // Note: For production, this should be done via OneSignal's REST API
    // from your backend server to ensure consistent timing across all users
    console.log(`Daily poll notification scheduled for ${hour}:${minute}`);
  }
}

export const notifications = Notifications.getInstance();
