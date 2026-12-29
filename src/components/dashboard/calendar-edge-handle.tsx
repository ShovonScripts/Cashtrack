import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { Elevation, FeatureColors, Radius, Spacing } from '@/constants/theme';
import { useDebts } from '@/context/debt-context';
import { useFinancialReminders } from '@/context/financial-reminders-context';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { getCalendarEntries } from '@/storage/calendar-storage';
import { getTodos } from '@/storage/todo-storage';
import { getMonthDayMarkers, parseDateKey, toDateKey } from '@/utils/calendar';
import { triggerHaptic, triggerSelectionHaptic } from '@/utils/motion';

const TAB_WIDTH = 48;
const TAB_HEIGHT = 58;
/** Matches the tab bar in (tabs)/_layout.tsx: 62 plus bottom inset (at least 10). */
const TAB_BAR_BASE = 62;
const EDGE_GAP = 16;
const POSITION_KEY = '@cashtrack/calendar-handle-position';

type Side = 'left' | 'right';
type SavedPosition = { side: Side; y: number };

/**
 * Draggable Calendar handle docked on the left or right edge of Home. Users
 * can drag it vertically and to either side of the screen; it snaps smoothly
 * to the nearest edge and remembers where it was left.
 */
export function CalendarEdgeHandle() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const now = useNow(60_000);
  const { reminders } = useFinancialReminders();
  const { debts } = useDebts();

  const [hasActivityToday, setHasActivityToday] = useState(false);
  const [hasSpecialToday, setHasSpecialToday] = useState(false);
  const [side, setSide] = useState<Side>('right');
  const [savedY, setSavedY] = useState<number | null>(null);

  const minY = insets.top + 60;
  const maxY = Math.max(minY, height - Math.max(insets.bottom, 10) - TAB_BAR_BASE - TAB_HEIGHT - EDGE_GAP);
  const defaultY = Math.min(Math.max(insets.top + 178, minY), maxY);
  const targetY = Math.min(Math.max(savedY ?? defaultY, minY), maxY);
  const targetX = side === 'left' ? 0 : Math.max(0, width - TAB_WIDTH);

  const translateX = useSharedValue(targetX);
  const translateY = useSharedValue(targetY);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const isDragging = useSharedValue(false);
  const snappedX = useSharedValue(-1);
  const snappedY = useSharedValue(-1);
  const todayKey = toDateKey(now);

  // Restore saved edge & height across app restarts.
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(POSITION_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<SavedPosition>;
        if (parsed.side === 'left' || parsed.side === 'right') setSide(parsed.side);
        if (typeof parsed.y === 'number' && Number.isFinite(parsed.y)) setSavedY(parsed.y);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Keep docked cleanly on its edge when restored or when screen dimensions change.
  useEffect(() => {
    if (Math.abs(snappedX.get() - targetX) < 0.5 && Math.abs(snappedY.get() - targetY) < 0.5) {
      snappedX.set(-1);
      snappedY.set(-1);
      return;
    }
    if (reduceMotion) {
      translateX.set(targetX);
      translateY.set(targetY);
    } else {
      translateX.set(withSpring(targetX, { duration: 320, dampingRatio: 0.82 }));
      translateY.set(withSpring(targetY, { duration: 320, dampingRatio: 0.82 }));
    }
  }, [targetX, targetY, reduceMotion, translateX, translateY, snappedX, snappedY]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const parsedToday = parseDateKey(todayKey) ?? new Date();
      const year = parsedToday.getFullYear();
      const month0 = parsedToday.getMonth();
      const day = parsedToday.getDate();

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
    }, [todayKey, reminders, debts]),
  );

  const persistPosition = useCallback((nextSide: Side, nextY: number) => {
    setSide(nextSide);
    setSavedY(nextY);
    triggerSelectionHaptic();
    AsyncStorage.setItem(POSITION_KEY, JSON.stringify({ side: nextSide, y: nextY })).catch(() => {});
  }, []);

  const openCalendar = useCallback(() => {
    triggerHaptic(ImpactFeedbackStyle.Medium);
    router.push('/calendar');
  }, []);

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      startX.set(translateX.get());
      startY.set(translateY.get());
      isDragging.set(true);
    })
    .onUpdate((event) => {
      const maxX = Math.max(0, width - TAB_WIDTH);
      translateX.set(Math.min(Math.max(startX.get() + event.translationX, 0), maxX));
      translateY.set(Math.min(Math.max(startY.get() + event.translationY, minY), maxY));
    })
    .onEnd((event) => {
      const nextSide: Side = translateX.get() + TAB_WIDTH / 2 < width / 2 ? 'left' : 'right';
      const snapX = nextSide === 'left' ? 0 : Math.max(0, width - TAB_WIDTH);
      const snapY = Math.min(Math.max(translateY.get(), minY), maxY);
      isDragging.set(false);
      snappedX.set(snapX);
      snappedY.set(snapY);
      if (reduceMotion) {
        translateX.set(snapX);
        translateY.set(snapY);
      } else {
        translateX.set(withSpring(snapX, { duration: 320, dampingRatio: 0.82, velocity: event.velocityX }));
        translateY.set(withSpring(snapY, { duration: 320, dampingRatio: 0.82, velocity: event.velocityY }));
      }
      scheduleOnRN(persistPosition, nextSide, snapY);
    })
    .onFinalize(() => {
      isDragging.set(false);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: withSpring(isDragging.get() && !reduceMotion ? 1.05 : 1, { duration: 200, dampingRatio: 0.85 }) },
    ],
  }));

  const isLeft = side === 'left';
  const gripBar = <View style={[styles.grip, { backgroundColor: theme.border }]} />;
  const dateContent = (
    <View style={styles.content}>
      <MaterialCommunityIcons name="calendar-month" size={16} color={theme.accent} />
      <ThemedText type="smallBold" style={styles.dayText} maxFontSizeMultiplier={1.2}>
        {now.getDate()}
      </ThemedText>
    </View>
  );

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.anchor, animatedStyle]}>
        <Pressable
          onPress={openCalendar}
          accessibilityRole="button"
          accessibilityLabel={`Open calendar, day ${now.getDate()}${hasSpecialToday ? ', special day today' : hasActivityToday ? ', items scheduled today' : ''}`}
          accessibilityHint="Tap to open calendar. Drag to move to either side of the screen."
          style={({ pressed }) => [
            styles.tab,
            Elevation.medium,
            isLeft ? styles.tabLeft : styles.tabRight,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
            pressed && styles.pressed,
          ]}>
          {isLeft ? dateContent : gripBar}
          {isLeft ? gripBar : dateContent}
          {hasActivityToday ? (
            <View
              style={[
                styles.dot,
                isLeft ? styles.dotLeft : styles.dotRight,
                { backgroundColor: hasSpecialToday ? FeatureColors.rose : theme.accent },
              ]}
            />
          ) : null}
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 20,
  },
  tab: {
    width: TAB_WIDTH,
    height: TAB_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabRight: {
    borderTopLeftRadius: Radius.large,
    borderBottomLeftRadius: Radius.large,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
  },
  tabLeft: {
    borderTopRightRadius: Radius.large,
    borderBottomRightRadius: Radius.large,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderLeftWidth: 0,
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
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
  },
  dotRight: {
    right: Spacing.two,
  },
  dotLeft: {
    left: Spacing.two,
  },
  pressed: {
    opacity: 0.85,
  },
});
