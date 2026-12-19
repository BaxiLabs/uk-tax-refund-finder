export interface PurchaseEnvironment {
  platform: string;
  iosApiKey?: string;
  androidApiKey?: string;
  webApiKey?: string;
}

export function readPublicRevenueCatKeys(): {
  iosApiKey?: string;
  androidApiKey?: string;
  webApiKey?: string;
} {
  return {
    iosApiKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
    androidApiKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
    webApiKey: process.env.EXPO_PUBLIC_REVENUECAT_WEB_API_KEY,
  };
}

/**
 * Expo web always uses mock purchases so the free → paywall → unlock flow
 * can be tested without store keys. Native builds also fall back to mock
 * mode when the matching RevenueCat public key is missing.
 */
export function shouldUseMockPurchases(env: PurchaseEnvironment): boolean {
  if (env.platform === 'web') {
    return true;
  }
  if (env.platform === 'ios') {
    return !env.iosApiKey;
  }
  if (env.platform === 'android') {
    return !env.androidApiKey;
  }
  return true;
}

export function apiKeyForPlatform(env: PurchaseEnvironment): string | undefined {
  if (env.platform === 'ios') {
    return env.iosApiKey;
  }
  if (env.platform === 'android') {
    return env.androidApiKey;
  }
  if (env.platform === 'web') {
    return env.webApiKey;
  }
  return undefined;
}
