import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let hapticsEnabled = false;

/** Returns whether in-app haptic feedback is currently enabled. */
export function isHapticsEnabled(): boolean {
  return hapticsEnabled;
}

/** Updates the module-level haptic feedback flag from user preferences. */
export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

export function triggerHaptic() {
  if (!hapticsEnabled || Platform.OS === 'web') return;
  try {
    void Haptics.selectionAsync();
  } catch {}
}
