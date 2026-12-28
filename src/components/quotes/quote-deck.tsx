import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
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
const OUT_MS = 150;
const IN_MS = 220;

/**
 * The day's quotes as a stack of cards. Tap for the next one, or swipe either
 * way; the arrows below do the same for anyone who cannot swipe.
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
  /** Where the next card comes in from: 1 right, -1 left, 0 not moving. */
  const enterFrom = useSharedValue(0);

  const count = quotes.length;
  const quote = quotes[index];

  // The old card is already off screen when the index changes, so the new one
  // is drawn there first and then slides in, with no flash of the old text.
  useEffect(() => {
    const from = enterFrom.get();
    if (from === 0) return;
    enterFrom.set(0);
    x.set(from * width);
    x.set(withTiming(0, { duration: IN_MS }));
  }, [index, enterFrom, width, x]);

  const change = (step: 1 | -1) => onIndexChange((index + step + count) % count);

  const go = (step: 1 | -1) => {
    if (count < 2) return;
    triggerHaptic();
    if (reduceMotion) {
      change(step);
      return;
    }
    x.set(
      withTiming(-step * width, { duration: OUT_MS }, (finished) => {
        if (!finished) return;
        enterFrom.set(step);
        scheduleOnRN(change, step);
      }),
    );
  };

  const pan = Gesture.Pan()
    .enabled(count > 1)
    // Sideways only, so the page still scrolls when the drag starts on the card.
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((event) => {
      x.set(event.translationX);
    })
    .onEnd((event) => {
      const far = Math.abs(event.translationX) > SWIPE_DISTANCE;
      const fast = Math.abs(event.velocityX) > SWIPE_VELOCITY && event.velocityX * event.translationX > 0;
      if (far || fast) scheduleOnRN(go, event.translationX < 0 ? 1 : -1);
      else x.set(withSpring(0, { damping: 18, stiffness: 180 }));
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${(x.get() / width) * 5}deg` }],
  }));

  return (
    <View style={styles.wrapper}>
      <View style={styles.stack}>
        {count > 1 ? (
          <>
            <View pointerEvents="none" style={[styles.under, styles.underFar]} />
            <View pointerEvents="none" style={[styles.under, styles.underNear]} />
          </>
        ) : null}
        <GestureDetector gesture={pan}>
          <Animated.View style={cardStyle}>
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

      {count > 1 ? (
        <View style={styles.controls}>
          <IconButton icon="chevron-left" label="Previous quote" onPress={() => go(-1)} />
          <View style={styles.middle}>
            <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {quotes.map((item, dot) => (
                <View
                  key={item.id}
                  style={[
                    styles.dot,
                    dot === index
                      ? { width: 22, backgroundColor: theme.accent }
                      : { width: 6, backgroundColor: theme.border },
                  ]}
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
  // Room under the card for the edges of the two cards behind it.
  stack: { paddingBottom: Spacing.three },
  under: { position: 'absolute', height: 80, borderRadius: Radius.xlarge },
  underNear: { bottom: Spacing.two, start: Spacing.three, end: Spacing.three, backgroundColor: LaunchQuoteColors.edge, opacity: 0.55 },
  underFar: { bottom: 0, start: Spacing.four + Spacing.two, end: Spacing.four + Spacing.two, backgroundColor: LaunchQuoteColors.edge, opacity: 0.28 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  middle: { flex: 1, alignItems: 'center', gap: Spacing.one },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 6, borderRadius: Radius.pill },
});
