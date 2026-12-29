import { LinearGradient } from 'expo-linear-gradient';
import { useLayoutEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TodayQuoteCard } from '@/components/quotes/today-quote-card';
import { ThemedText } from '@/components/themed-text';
import { IconButton } from '@/components/ui';
import type { FinancialQuote } from '@/constants/quotes';
import { LaunchQuoteColors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { triggerHaptic } from '@/utils/motion';

type QuoteDeckProps = {
  /** The day's quotes. The first is the one shown everywhere else today. */
  quotes: readonly FinancialQuote[];
  index: number;
  onIndexChange: (index: number) => void;
  dateLabel: string;
  isSaved: (id: string) => boolean;
  onToggleSave: (quote: FinancialQuote) => void;
  onShare: (quote: FinancialQuote) => void;
  onCopy: (quote: FinancialQuote) => void;
};

const SWIPE_DISTANCE = 70;
const SWIPE_VELOCITY = 600;
const EXIT_MS = 210;
const EXIT_OVERSHOOT = 56;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function DeckDot({ active, accentColor, borderColor }: { active: boolean; accentColor: string; borderColor: string }) {
  const dotStyle = useAnimatedStyle(
    () => ({
      width: withTiming(active ? 22 : 6, {
        duration: 180,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      }),
      backgroundColor: active ? accentColor : borderColor,
    }),
    [active, accentColor, borderColor],
  );

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

/**
 * The day's quotes as a physical three-layer stack of cards. Tap for the next
 * one, or swipe either way; the arrows below do the same for anyone who cannot
 * swipe.
 */
export function QuoteDeck({
  quotes,
  index,
  onIndexChange,
  dateLabel,
  isSaved,
  onToggleSave,
  onShare,
  onCopy,
}: QuoteDeckProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const width = Math.max(1, Math.min(useWindowDimensions().width, MaxContentWidth));
  const x = useSharedValue(0);
  const isExiting = useSharedValue(false);

  const count = quotes.length;
  const quote = quotes[index];
  const nextIndex = (index + 1) % count;
  const prevIndex = (index - 1 + count) % count;
  const nextQuote = quotes[nextIndex];
  const prevQuote = quotes[prevIndex];

  // Reset synchronously on commit when the active card changes so the card that
  // rose to full scale underneath seamlessly becomes the top card with no flash.
  useLayoutEffect(() => {
    x.set(0);
    isExiting.set(false);
  }, [index, quote.id, x, isExiting]);

  const commitStep = (step: 1 | -1) => onIndexChange((index + step + count) % count);

  const go = (step: 1 | -1) => {
    if (count < 2 || isExiting.get()) return;
    triggerHaptic();
    if (reduceMotion) {
      commitStep(step);
      return;
    }
    isExiting.set(true);
    x.set(
      withTiming(-step * (width + EXIT_OVERSHOOT), { duration: EXIT_MS, easing: EASE_OUT }, (finished) => {
        if (finished) scheduleOnRN(commitStep, step);
        else isExiting.set(false);
      }),
    );
  };

  const pan = Gesture.Pan()
    .enabled(count > 1)
    // Sideways only, so the page still scrolls when the drag starts on the card.
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((event) => {
      if (isExiting.get()) return;
      x.set(event.translationX);
    })
    .onEnd((event, success) => {
      if (isExiting.get()) return;
      if (!success) {
        x.set(withSpring(0, { duration: 360, dampingRatio: 0.82 }));
        return;
      }
      const far = Math.abs(event.translationX) > SWIPE_DISTANCE;
      const fast = Math.abs(event.velocityX) > SWIPE_VELOCITY && event.velocityX * event.translationX > 0;
      if (far || fast) {
        const step: 1 | -1 = event.translationX < 0 ? 1 : -1;
        isExiting.set(true);
        scheduleOnRN(triggerHaptic);
        if (reduceMotion) {
          x.set(0);
          scheduleOnRN(commitStep, step);
          return;
        }
        const speedBoost = Math.min(80, Math.abs(event.velocityX) * 0.045);
        const duration = Math.max(120, Math.round(EXIT_MS - speedBoost));
        x.set(
          withTiming(-step * (width + EXIT_OVERSHOOT), { duration, easing: EASE_OUT }, (finished) => {
            if (finished) scheduleOnRN(commitStep, step);
            else isExiting.set(false);
          }),
        );
      } else {
        x.set(withSpring(0, { duration: 360, dampingRatio: 0.82, velocity: event.velocityX }));
      }
    });

  const topCardStyle = useAnimatedStyle(() => {
    const tx = x.get();
    if (reduceMotion) {
      return { transform: [{ translateX: tx }] };
    }
    const absX = Math.abs(tx);
    return {
      transform: [
        { translateX: tx },
        { translateY: Math.min(14, absX * 0.04) },
        { rotate: `${(tx / width) * 7}deg` },
      ],
      opacity: interpolate(absX, [0, width * 0.82, width + EXIT_OVERSHOOT], [1, 0.96, 0.35], Extrapolation.CLAMP),
    };
  });

  const nextCardStyle = useAnimatedStyle(() => {
    const tx = x.get();
    const visible = count === 2 || tx <= 0;
    if (!visible) return { opacity: 0 };
    if (reduceMotion) {
      return {
        opacity: 0.88,
        transform: [{ translateY: 10 }, { scale: 0.95 }],
      };
    }
    const progress = Math.min(1, Math.abs(tx) / (width * 0.65));
    return {
      opacity: interpolate(progress, [0, 1], [0.88, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(progress, [0, 1], [10, 0], Extrapolation.CLAMP) },
        { scale: interpolate(progress, [0, 1], [0.95, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const prevCardStyle = useAnimatedStyle(() => {
    const tx = x.get();
    if (tx <= 0) return { opacity: 0 };
    if (reduceMotion) {
      return {
        opacity: 0.88,
        transform: [{ translateY: 10 }, { scale: 0.95 }],
      };
    }
    const progress = Math.min(1, Math.abs(tx) / (width * 0.65));
    return {
      opacity: interpolate(progress, [0, 1], [0.88, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(progress, [0, 1], [10, 0], Extrapolation.CLAMP) },
        { scale: interpolate(progress, [0, 1], [0.95, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const backCardStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return {
        opacity: 0.46,
        transform: [{ translateY: 19 }, { scale: 0.9 }],
      };
    }
    const progress = Math.min(1, Math.abs(x.get()) / (width * 0.65));
    return {
      opacity: interpolate(progress, [0, 1], [0.46, 0.78], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(progress, [0, 1], [19, 10], Extrapolation.CLAMP) },
        { scale: interpolate(progress, [0, 1], [0.9, 0.95], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <View style={styles.wrapper}>
      <View style={styles.stack}>
        <View style={styles.stage}>
          {count > 2 ? (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.layer, styles.backCard, backCardStyle]}>
              <LinearGradient
                colors={[LaunchQuoteColors.base, LaunchQuoteColors.mid, LaunchQuoteColors.edge]}
                locations={[0, 0.62, 1]}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          ) : null}

          {count > 1 ? (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.layer, nextCardStyle]}>
              <TodayQuoteCard
                decorative
                quote={nextQuote}
                eyebrow={nextIndex === 0 ? 'QUOTE OF THE DAY' : 'MORE FOR TODAY'}
                dateLabel={dateLabel}
                position={`${nextIndex + 1} of ${count}`}
                saved={isSaved(nextQuote.id)}
                onNext={() => {}}
                onToggleSave={() => {}}
                onShare={() => {}}
                onCopy={() => {}}
              />
            </Animated.View>
          ) : null}

          {count > 2 ? (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.layer, prevCardStyle]}>
              <TodayQuoteCard
                decorative
                quote={prevQuote}
                eyebrow={prevIndex === 0 ? 'QUOTE OF THE DAY' : 'MORE FOR TODAY'}
                dateLabel={dateLabel}
                position={`${prevIndex + 1} of ${count}`}
                saved={isSaved(prevQuote.id)}
                onNext={() => {}}
                onToggleSave={() => {}}
                onShare={() => {}}
                onCopy={() => {}}
              />
            </Animated.View>
          ) : null}

          <GestureDetector gesture={pan}>
            <Animated.View style={topCardStyle}>
              <TodayQuoteCard
                quote={quote}
                eyebrow={index === 0 ? 'QUOTE OF THE DAY' : 'MORE FOR TODAY'}
                dateLabel={dateLabel}
                position={`${index + 1} of ${count}`}
                saved={isSaved(quote.id)}
                onNext={() => go(1)}
                onToggleSave={() => onToggleSave(quote)}
                onShare={() => onShare(quote)}
                onCopy={() => onCopy(quote)}
              />
            </Animated.View>
          </GestureDetector>
        </View>
      </View>

      {count > 1 ? (
        <View style={styles.controls}>
          <IconButton icon="chevron-left" label="Previous quote" onPress={() => go(-1)} />
          <View style={styles.middle}>
            <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {quotes.map((item, dot) => (
                <DeckDot
                  key={item.id}
                  active={dot === index}
                  accentColor={theme.accent}
                  borderColor={theme.border}
                />
              ))}
            </View>
            <ThemedText type="caption" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {index + 1} of {count} · tap or swipe the card
            </ThemedText>
          </View>
          <IconButton icon="next" label="Next quote" onPress={() => go(1)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.two },
  // Room under the stage for the peeking second and third cards.
  stack: { paddingBottom: 22 },
  stage: { overflow: 'visible' },
  layer: { ...StyleSheet.absoluteFillObject },
  backCard: {
    borderRadius: Radius.xlarge,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: LaunchQuoteColors.hairline,
  },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  middle: { flex: 1, alignItems: 'center', gap: Spacing.one },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 6, borderRadius: Radius.pill },
});
