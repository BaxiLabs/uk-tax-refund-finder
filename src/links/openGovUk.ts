import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';
import { isGovUkUrl } from '../ui/format';

export async function openGovUkUrl(url: string): Promise<void> {
  if (!isGovUkUrl(url)) {
    return;
  }
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
}
