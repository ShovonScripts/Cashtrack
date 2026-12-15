import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  CountdownCard,
  countdownSentence,
  YearProgressFooter,
} from '@/components/launch-quote/countdown-tiles';
import { LaunchQuoteColors, Palette, Radius, Spacing, Typography } from '@/constants/theme';
import type { YearProgress } from '@/utils/year-progress';
import { COUNTDOWN_MODES, formatCountdownLeft } from '@/utils/year-progress';

const COUNTDOWN_ROTATE_MS = 7_000;
const COUNTDOWN_FADE_OUT_MS = 150;
const COUNTDOWN_FADE_IN_MS = 220;

type YearProgressPanelProps = {
  progress: YearProgress;
  height: number;
  topPadding: number;
  bottomPadding?: number;
  /** True while the greeting page is showing, so screen readers and animations pause. */
  hidden?: boolean;
};

/**
 * Second vertical page of the Home cover: shows the watch-style "Time left"
 * flip tiles (days & weeks left this month and this year) together with the
 * rotating year-progress bar from the opening screen.
 */
export function YearProgressPanel({
  progress,
  height,
  topPadding,
  bottomPadding = 28,
  hidden = false,
}: YearProgressPanelProps) {
  const [countdownMode, setCountdownMode] = useState(0);
  const countdownOpacity = useSharedValue(1);
  const countdownOffset = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  const advanceCountdown = useCallback(() => {
    setCountdownMode((mode) => (mode + 1) % COUNTDOWN_MODES);
  }, []);

  const countdownStyle = useAnimatedStyle(() => ({
    opacity: countdownOpacity.value,
    transform: [{ translateY: countdownOffset.value }],
  }));

  // Cycle days → hours → minutes every 7 seconds, with a gentle rise-and-fade.
  // Paused while off-screen or when the system asks for reduced motion.
  useEffect(() => {
    if (hidden || reducedMotion) return;

    const timer = setInterval(() => {
      countdownOpacity.value = withTiming(
        0,
        { duration: COUNTDOWN_FADE_OUT_MS },
        (finished) => {
          if (!finished) return;
          countdownOffset.value = 4;
          runOnJS(advanceCountdown)();
          countdownOpacity.value = withTiming(1, { duration: COUNTDOWN_FADE_IN_MS });
          countdownOffset.value = withTiming(0, { duration: COUNTDOWN_FADE_IN_MS });
        }
      );
    }, COUNTDOWN_ROTATE_MS);

    return () => clearInterval(timer);
  }, [hidden, reducedMotion, advanceCountdown, countdownOffset, countdownOpacity]);

  const countdownText = formatCountdownLeft(progress, countdownMode);

  return (
    <View
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[
        styles.container,
        { height, paddingTop: topPadding, paddingBottom: bottomPadding },
      ]}>
      {/* Top-left badge balances the floating "Greeting" chip on the top-right. */}
      <View style={styles.headerBadge}>
        <MaterialCommunityIcons name="calendar-clock" size={13} color={LaunchQuoteColors.author} />
        <Text style={styles.headerBadgeText} numberOfLines={1}>
          YEAR PROGRESS
        </Text>
      </View>

      <View
        accessible
        accessibilityLabel={`${countdownSentence(progress)} Year ${progress.year}, ${progress.yearPercent} percent elapsed, day ${progress.dayOfYear} of ${progress.daysInYear}, ${formatCountdownLeft(progress, countdownMode)}.`}
        style={styles.body}>
        <CountdownCard
          progress={progress}
          compact
          paused={hidden}
          surface="cover"
        />

        <YearProgressFooter
          progress={progress}
          countdownNode={
            <Animated.View style={[styles.countdownWrap, countdownStyle]}>
              <Text style={styles.countdownText} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                {countdownText}
              </Text>
            </Animated.View>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    justifyContent: 'flex-start',
    gap: 10,
  },
  headerBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 30,
    paddingHorizontal: 11,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(8, 12, 28, 0.42)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  headerBadgeText: {
    color: Palette.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  body: {
    gap: 14,
  },
  countdownWrap: {
    flexShrink: 0,
    alignItems: 'flex-end',
  },
  countdownText: {
    ...Typography.caption,
    color: LaunchQuoteColors.text,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
