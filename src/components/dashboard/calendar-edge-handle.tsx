import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { Elevation, FeatureColors, MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useDebts } from '@/context/debt-context';
import { useFinancialReminders } from '@/context/financial-reminders-context';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { getCalendarEntries } from '@/storage/calendar-storage';
import { getTodos } from '@/storage/todo-storage';
import { getMonthDayMarkers } from '@/utils/calendar';
import { triggerHaptic } from '@/utils/motion';

const MAX_DRAG = 64;
const OPEN_DISTANCE = 32;
const OPEN_VELOCITY = 450;

/**
 * Right-edge pull-tab docked on Home. Swipe left from this tab (or tap it)
 * to open the Master Calendar without interfering with Android's system back
 * gesture or Home's horizontal carousels.
 */
export function CalendarEdgeHandle() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const now = useNow(60_000);
  const { reminders } = useFinancialReminders();
  const { debts } = useDebts();
  const [hasActivityToday, setHasActivityToday] = useState(false);
  const [hasSpecialToday, setHasSpecialToday] = useState(false);

  const dragX = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const year = now.getFullYear();
      const month0 = now.getMonth();
      const day = now.getDate();

      Promise.all([getCalendarEntries(), getTodos()])
        .then(([entries, todos]) => {
          if (cancelled) return;
          const markers = getMonthDayMarkers({
            year,
            month0,
            entries,
            todos,
            bills: reminders,
            debts,
          });
          const todayMarker = markers.get(day);
          setHasActivityToday(Boolean(todayMarker && todayMarker.count > 0));
          setHasSpecialToday(Boolean(todayMarker?.categories.includes('special')));
        })
        .catch(() => {});

      return () => {
        cancelled = true;
      };
    }, [now, reminders, debts]),
  );

  const openCalendar = useCallback(() => {
    triggerHaptic(ImpactFeedbackStyle.Medium);
    router.push('/calendar');
  }, []);

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-16, 16])
    .onUpdate((event) => {
      const clamped = Math.max(-MAX_DRAG, Math.min(0, event.translationX));
      dragX.set(reduceMotion ? 0 : clamped);
    })
    .onEnd((event, success) => {
      const shouldOpen =
        success && (event.translationX < -OPEN_DISTANCE || (event.velocityX < -OPEN_VELOCITY && event.translationX < -10));
      dragX.set(withSpring(0, { duration: 300, dampingRatio: 0.82, velocity: event.velocityX }));
      if (shouldOpen) {
        scheduleOnRN(openCalendar);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.get() }],
  }));

  return (
    <View style={[styles.anchor, { top: insets.top + 178 }]} pointerEvents="box-none">
      <GestureDetector gesture={pan}>
        <Animated.View style={animatedStyle}>
          <Pressable
            onPress={openCalendar}
            accessibilityRole="button"
            accessibilityLabel={`Open calendar, day ${now.getDate()}${hasSpecialToday ? ', special day today' : hasActivityToday ? ', items scheduled today' : ''}`}
            accessibilityHint="Tap or swipe left from this tab to open the calendar"
            style={({ pressed }) => [
              styles.tab,
              Elevation.medium,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
              pressed && styles.pressed,
            ]}>
            <View style={[styles.grip, { backgroundColor: theme.border }]} />
            <View style={styles.content}>
              <MaterialCommunityIcons name="calendar-month" size={16} color={theme.accent} />
              <ThemedText type="smallBold" style={styles.dayText} maxFontSizeMultiplier={1.2}>
                {now.getDate()}
              </ThemedText>
            </View>
            {hasActivityToday ? (
              <View
                style={[
                  styles.dot,
                  { backgroundColor: hasSpecialToday ? FeatureColors.rose : theme.accent },
                ]}
              />
            ) : null}
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 0,
    zIndex: 20,
  },
  tab: {
    minWidth: MinTouchTarget,
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingStart: Spacing.two,
    paddingEnd: Spacing.two + 2,
    paddingVertical: Spacing.two,
    borderTopStartRadius: Radius.large,
    borderBottomStartRadius: Radius.large,
    borderWidth: StyleSheet.hairlineWidth,
    borderEndWidth: 0,
  },
  grip: {
    width: 3,
    height: 18,
    borderRadius: Radius.pill,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayText: {
    lineHeight: 16,
  },
  dot: {
    position: 'absolute',
    top: Spacing.two,
    end: Spacing.two,
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
