import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

import { isHapticsEnabled } from '@/utils/haptics';

export function triggerHaptic(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) {
  if (!isHapticsEnabled() || Platform.OS === 'web') return;
  Haptics.impactAsync(style).catch(() => {});
}

export function triggerNotificationHaptic(type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success) {
  if (!isHapticsEnabled() || Platform.OS === 'web') return;
  Haptics.notificationAsync(type).catch(() => {});
}

export function triggerSelectionHaptic() {
  if (!isHapticsEnabled() || Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}
