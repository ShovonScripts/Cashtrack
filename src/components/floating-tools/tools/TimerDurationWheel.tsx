import { useAudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Elevation, MinTouchTarget, Radius, Spacing, WheelColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { triggerSelectionHaptic } from '@/utils/motion';
import { formatDurationLabel, MAX_TIMER_MS } from '@/utils/stopwatch';

/** How far you drag sideways for the drum to turn by one minute. */
const DRAG_PIXELS_PER_NOTCH = 14;
/** Rendered positions around the current value: -3 .. +3 for smooth cylindrical wrap. */
const SLOTS = [-3, -2, -1, 0, 1, 2, 3] as const;
/** Wide enough for the largest value the drum reaches (1439). */
const ITEM_WIDTH = 56;
const FACE_HEIGHT = 56;
/** Knurled gear grip bands along the top and bottom edge of the drum. */
const RAIL_HEIGHT = 9;
/** Width of one alternating light+dark gear tooth pair (2 * (4 + 2)). */
const RIDGE_UNIT_WIDTH = 6;
const RIDGE_PAIR_WIDTH = RIDGE_UNIT_WIDTH * 2;
const RIDGE_COUNT = 64;
const RAIL_OVERSHOOT = 28;

const MIN_MINUTES = 1;
const MAX_MINUTES = Math.floor(MAX_TIMER_MS / 60_000);
const SNAP_SPRING = { damping: 20, stiffness: 300, mass: 0.7 } as const;

type TimerDurationWheelProps = {
  minutes: number;
  onMinutesChange: (minutes: number) => void;
  onStart: () => void;
  loading: boolean;
};

type WheelSlotProps = {
  slot: number;
  candidate: number;
  inRange: boolean;
  wheelPos: SharedValue<number>;
  baseValue: SharedValue<number>;
};

function WheelSlot({ slot, candidate, inRange, wheelPos, baseValue }: WheelSlotProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const dist = slot - (wheelPos.get() - baseValue.get());
    const absDist = Math.abs(dist);
    return {
      transform: [
        { translateX: dist * ITEM_WIDTH },
        { scale: interpolate(absDist, [0, 1, 2, 3], [1.14, 0.86, 0.68, 0.54], Extrapolation.CLAMP) },
      ],
      opacity: interpolate(absDist, [0, 1, 2, 3], [1, 0.58, 0.3, 0.1], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View style={[styles.slot, animatedStyle]}>
      <ThemedText
        type="defaultBold"
        style={[styles.digit, { color: slot === 0 ? WheelColors.digit : WheelColors.digitDim }]}>
        {inRange ? String(candidate).padStart(2, '0') : ''}
      </ThemedText>
    </Animated.View>
  );
}

/**
 * Sets how many minutes a timer runs on a brushed-metal knurled drum.
 * Drag or flick left/right for momentum, or tap either side of the window to step.
 */
export function TimerDurationWheel({ minutes, onMinutesChange, onStart, loading }: TimerDurationWheelProps) {
  const theme = useTheme();
  const player = useAudioPlayer(require('../../../../assets/sounds/timer_tick.wav'));

  const value = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(minutes)));

  const wheelPos = useSharedValue(value);
  const baseValue = useSharedValue(value);
  const startPos = useSharedValue(value);
  const faceWidth = useSharedValue(0);

  // Sync external prop changes (e.g. quick minute chips or custom timer) into the wheel.
  useEffect(() => {
    baseValue.set(value);
    if (Math.abs(wheelPos.get() - value) >= 0.5) {
      wheelPos.set(withSpring(value, SNAP_SPRING));
    }
  }, [value, baseValue, wheelPos]);

  const playTick = useCallback(() => {
    void player
      .seekTo(0)
      .then(() => player.play())
      .catch((error: unknown) => console.warn('Timer wheel tick could not be played.', error));
  }, [player]);

  const commitMinute = useCallback(
    (nextRaw: number) => {
      const next = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, nextRaw));
      if (next === baseValue.get()) return;
      baseValue.set(next);
      onMinutesChange(next);
      triggerSelectionHaptic();
      playTick();
    },
    [baseValue, onMinutesChange, playTick],
  );

  const stepBy = useCallback(
    (steps: number) => {
      if (steps === 0) return;
      const next = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, baseValue.get() + steps));
      if (next === baseValue.get()) return;
      baseValue.set(next);
      wheelPos.set(withSpring(next, SNAP_SPRING));
      onMinutesChange(next);
      triggerSelectionHaptic();
      playTick();
    },
    [baseValue, wheelPos, onMinutesChange, playTick],
  );

  useAnimatedReaction(
    () => Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(wheelPos.get()))),
    (next, prev) => {
      if (prev !== null && next !== prev) {
        scheduleOnRN(commitMinute, next);
      }
    },
  );

  const stepRef = useRef(stepBy);
  useEffect(() => {
    stepRef.current = stepBy;
  }, [stepBy]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    let wheelDelta = 0;

    const handleWheel = (event: WheelEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('#timer-duration-wheel')) return;

      event.preventDefault();
      const deltaScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 800 : 1;
      wheelDelta += event.deltaY * deltaScale;
      const steps = Math.trunc(wheelDelta / 100);
      if (steps !== 0) {
        wheelDelta -= steps * 100;
        stepRef.current(-steps);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, []);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .onStart(() => {
      startPos.set(wheelPos.get());
    })
    .onUpdate((event) => {
      const deltaNotches = event.translationX / DRAG_PIXELS_PER_NOTCH;
      const clamped = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, startPos.get() + deltaNotches));
      wheelPos.set(clamped);
    })
    .onEnd((event) => {
      const velocityNotches = event.velocityX / DRAG_PIXELS_PER_NOTCH;
      if (Math.abs(event.velocityX) > 140) {
        wheelPos.set(
          withDecay(
            {
              velocity: velocityNotches,
              deceleration: 0.992,
              clamp: [MIN_MINUTES, MAX_MINUTES],
            },
            (finished) => {
              if (finished) {
                const target = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(wheelPos.get())));
                wheelPos.set(withSpring(target, SNAP_SPRING));
              }
            },
          ),
        );
      } else {
        const target = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(wheelPos.get())));
        wheelPos.set(withSpring(target, SNAP_SPRING));
      }
    });

  const tapGesture = Gesture.Tap()
    .maxDistance(10)
    .onEnd((event, success) => {
      if (success) scheduleOnRN(stepBy, event.x < faceWidth.get() / 2 ? -1 : 1);
    });

  // Wrap modulo one tooth pair so the knurled gear teeth roll seamlessly even during fast flicks.
  const animatedRailStyle = useAnimatedStyle(() => {
    const rawPx = -(wheelPos.get() * DRAG_PIXELS_PER_NOTCH);
    const wrapped = ((rawPx % RIDGE_PAIR_WIDTH) + RIDGE_PAIR_WIDTH) % RIDGE_PAIR_WIDTH;
    return { transform: [{ translateX: wrapped - RIDGE_PAIR_WIDTH }] };
  });

  const ridges = useMemo(
    () =>
      Array.from({ length: RIDGE_COUNT }, (_, index) => (
        <View
          key={index}
          style={[
            styles.ridge,
            index % 2 === 0
              ? {
                  backgroundColor: WheelColors.ridgeLight,
                  borderLeftColor: WheelColors.ridgeLightTop,
                  borderRightColor: WheelColors.ridgeLightBottom,
                }
              : {
                  backgroundColor: WheelColors.ridgeDark,
                  borderLeftColor: WheelColors.ridgeDarkTop,
                  borderRightColor: WheelColors.ridgeDarkBottom,
                },
          ]}
        />
      )),
    [],
  );

  const selectedLabel = formatDurationLabel(value * 60_000);

  return (
    <View style={styles.selector}>
      <View style={styles.selectorHeader}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.summary}
          accessibilityLiveRegion="polite">
          Rings in {selectedLabel}
        </ThemedText>
        <Button
          label="Start timer"
          accessibilityLabel={`Start timer for ${selectedLabel}`}
          onPress={onStart}
          loading={loading}
          style={styles.startButton}
        />
      </View>

      <LinearGradient
        colors={[WheelColors.housingTop, WheelColors.housing, WheelColors.housingBottom]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.housing, Elevation.medium]}>
        <View pointerEvents="none" style={styles.housingHighlight} />

        <GestureDetector gesture={Gesture.Race(panGesture, tapGesture)}>
          <View
            nativeID="timer-duration-wheel"
            onLayout={(event) => faceWidth.set(event.nativeEvent.layout.width)}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Timer minutes"
            accessibilityHint="Drag or flick left or right, or tap either side of the number, to change it."
            accessibilityValue={{ min: MIN_MINUTES, max: MAX_MINUTES, now: value, text: selectedLabel }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) => stepBy(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
            style={styles.drum}>
            <View style={styles.drumFace}>
              <Animated.View style={[styles.rail, styles.railTop, animatedRailStyle]}>{ridges}</Animated.View>
              <Animated.View style={[styles.rail, styles.railBottom, animatedRailStyle]}>{ridges}</Animated.View>

              <View style={styles.strip}>
                {SLOTS.map((slot) => {
                  const candidate = value + slot;
                  const inRange = candidate >= MIN_MINUTES && candidate <= MAX_MINUTES;
                  return (
                    <WheelSlot
                      key={slot}
                      slot={slot}
                      candidate={candidate}
                      inRange={inRange}
                      wheelPos={wheelPos}
                      baseValue={baseValue}
                    />
                  );
                })}
              </View>

              {/* Horizontal 3D cylinder curvature */}
              <LinearGradient
                pointerEvents="none"
                colors={[
                  WheelColors.shadeStrong,
                  WheelColors.shade,
                  'transparent',
                  WheelColors.glossSoft,
                  'transparent',
                  WheelColors.shade,
                  WheelColors.shadeStrong,
                ]}
                locations={[0, 0.14, 0.34, 0.5, 0.66, 0.86, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Vertical cylinder rim lighting */}
              <LinearGradient
                pointerEvents="none"
                colors={[
                  WheelColors.shadeStrong,
                  'transparent',
                  WheelColors.glossSoft,
                  'transparent',
                  WheelColors.shadeStrong,
                ]}
                locations={[0, 0.18, 0.45, 0.82, 1]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Center selection lens & detent pointers */}
              <View pointerEvents="none" style={styles.windowMark}>
                <View style={[styles.detentPip, styles.detentTop, { backgroundColor: theme.accent }]} />
                <View style={[styles.detentPip, styles.detentBottom, { backgroundColor: theme.accent }]} />
              </View>
            </View>
          </View>
        </GestureDetector>

        <ThemedText type="caption" style={styles.unitLabel}>
          minutes · drag or flick
        </ThemedText>

        <View pointerEvents="none" style={styles.housingBottomEdge} />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  selector: {
    width: '100%',
    gap: Spacing.two,
  },
  selectorHeader: {
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  summary: { flex: 1 },
  startButton: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.two,
  },

  housing: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    gap: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderTopColor: WheelColors.housingTop,
    borderLeftColor: WheelColors.housingLeft,
    borderRightColor: WheelColors.housingRight,
    borderBottomColor: WheelColors.housingBottom,
    borderRadius: Radius.medium,
    backgroundColor: WheelColors.housing,
  },
  housingHighlight: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 1,
    backgroundColor: WheelColors.gloss,
  },
  housingBottomEdge: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 2,
    height: 1,
    backgroundColor: WheelColors.shadeStrong,
  },
  unitLabel: { fontSize: 11, textAlign: 'center', color: WheelColors.digitDim },

  drum: {
    width: '100%',
    cursor: 'ew-resize',
    touchAction: 'pan-y',
    userSelect: 'none',
  },
  drumFace: {
    height: FACE_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: 1,
    borderTopColor: WheelColors.faceTop,
    borderLeftColor: WheelColors.faceLeft,
    borderRightColor: WheelColors.faceRight,
    borderBottomColor: WheelColors.faceBottom,
    borderRadius: Radius.small,
    backgroundColor: WheelColors.face,
  },

  strip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: RAIL_HEIGHT,
    height: FACE_HEIGHT - RAIL_HEIGHT * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    position: 'absolute',
    width: ITEM_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 22,
    lineHeight: FACE_HEIGHT - RAIL_HEIGHT * 2,
    fontVariant: ['tabular-nums'],
  },

  rail: {
    position: 'absolute',
    left: -RAIL_OVERSHOOT,
    right: -RAIL_OVERSHOOT,
    height: RAIL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  railTop: { top: 0 },
  railBottom: { bottom: 0 },
  ridge: {
    width: 4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderRadius: 1,
    marginHorizontal: 1,
  },

  windowMark: {
    position: 'absolute',
    top: RAIL_HEIGHT,
    bottom: RAIL_HEIGHT,
    left: '50%',
    width: ITEM_WIDTH,
    marginLeft: -ITEM_WIDTH / 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderLeftColor: WheelColors.shadeStrong,
    borderRightColor: WheelColors.glossSoft,
    backgroundColor: WheelColors.glossSoft,
    opacity: 0.9,
  },
  detentPip: {
    position: 'absolute',
    left: '50%',
    marginLeft: -5,
    width: 10,
    height: 3,
    borderRadius: 2,
  },
  detentTop: { top: 0 },
  detentBottom: { bottom: 0 },
});
