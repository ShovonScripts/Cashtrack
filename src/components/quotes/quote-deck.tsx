import { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TodayQuoteCard } from '@/components/quotes/today-quote-card';
import { ThemedText } from '@/components/themed-text';
import { IconButton } from '@/components/ui';
import type { FinancialQuote } from '@/constants/quotes';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { triggerHaptic, triggerSelectionHaptic } from '@/utils/motion';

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

const CARD_GAP = 10;
const PEEK_INSET = 26;

type CarouselSlideProps = {
  quote: FinancialQuote;
  itemIndex: number;
  total: number;
  active: boolean;
  cardWidth: number;
  snapInterval: number;
  scrollX: SharedValue<number>;
  reduceMotion: boolean;
  dateLabel: string;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
  onShare: () => void;
  onCopy: () => void;
};

function CarouselSlide({
  quote,
  itemIndex,
  total,
  active,
  cardWidth,
  snapInterval,
  scrollX,
  reduceMotion,
  dateLabel,
  saved,
  onPress,
  onToggleSave,
  onShare,
  onCopy,
}: CarouselSlideProps) {
  const slideStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] };
    }
    const distance = (scrollX.get() - itemIndex * snapInterval) / snapInterval;
    const absDist = Math.min(1, Math.abs(distance));
    return {
      opacity: interpolate(absDist, [0, 1], [1, 0.72], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(absDist, [0, 1], [0, 6], Extrapolation.CLAMP) },
        { scale: interpolate(absDist, [0, 1], [1, 0.94], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <Animated.View
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={[{ width: cardWidth }, slideStyle]}>
      <TodayQuoteCard
        decorative={!active}
        quote={quote}
        eyebrow={itemIndex === 0 ? 'QUOTE OF THE DAY' : 'MORE FOR TODAY'}
        dateLabel={dateLabel}
        position={`${itemIndex + 1} of ${total}`}
        saved={saved}
        onNext={onPress}
        onToggleSave={onToggleSave}
        onShare={onShare}
        onCopy={onCopy}
      />
    </Animated.View>
  );
}

type CarouselDotProps = {
  itemIndex: number;
  snapInterval: number;
  scrollX: SharedValue<number>;
  accentColor: string;
  borderColor: string;
};

function CarouselDot({ itemIndex, snapInterval, scrollX, accentColor, borderColor }: CarouselDotProps) {
  const dotStyle = useAnimatedStyle(() => {
    const distance = Math.min(1, Math.abs(scrollX.get() - itemIndex * snapInterval) / snapInterval);
    return {
      width: interpolate(distance, [0, 1], [22, 6], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(distance, [0, 1], [accentColor, borderColor]),
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

/**
 * The day's quotes as a horizontal snapping carousel. Neighbouring cards peek
 * from both edges and glide smoothly into focus on the UI thread as you swipe,
 * tap a card, or use the arrows below.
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
  const windowWidth = useWindowDimensions().width;
  const [viewportWidth, setViewportWidth] = useState(() => Math.max(1, Math.min(windowWidth, MaxContentWidth)));

  const count = quotes.length;
  const sideInset = count > 1 ? PEEK_INSET : Spacing.three;
  const cardWidth = Math.max(1, viewportWidth - sideInset * 2);
  const snapInterval = cardWidth + CARD_GAP;
  const deckKey = quotes.map((item) => item.id).join('|');

  const scrollRef = useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);
  const scrollX = useSharedValue(index * snapInterval);
  const suppressHaptic = useSharedValue(false);
  const lastIndexRef = useRef(index);
  const latestIndexRef = useRef(index);

  useEffect(() => {
    latestIndexRef.current = index;
  }, [index]);

  useEffect(() => {
    const safeIndex = Math.max(0, Math.min(count - 1, latestIndexRef.current));
    const offset = safeIndex * snapInterval;
    scrollX.set(offset);
    lastIndexRef.current = safeIndex;
    scrollRef.current?.scrollTo({ x: offset, y: 0, animated: false });
  }, [deckKey, snapInterval, count, scrollX]);

  const scrollHandler = useAnimatedScrollHandler({
    onBeginDrag: () => {
      suppressHaptic.set(false);
    },
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  useAnimatedReaction(
    () => Math.max(0, Math.min(count - 1, Math.round(scrollX.get() / snapInterval))),
    (currentPage, previousPage) => {
      if (previousPage !== null && currentPage !== previousPage && !suppressHaptic.get()) {
        scheduleOnRN(triggerSelectionHaptic);
      }
    },
    [count, snapInterval],
  );

  const commitIndexFromOffset = (offsetX: number) => {
    const settled = Math.max(0, Math.min(count - 1, Math.round(offsetX / snapInterval)));
    if (settled !== lastIndexRef.current) {
      lastIndexRef.current = settled;
      onIndexChange(settled);
    }
  };

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    suppressHaptic.set(false);
    commitIndexFromOffset(event.nativeEvent.contentOffset.x);
  };

  const handleScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const targetX = event.nativeEvent.targetContentOffset?.x;
    if (typeof targetX === 'number') {
      commitIndexFromOffset(targetX);
      return;
    }
    const velocityX = event.nativeEvent.velocity?.x;
    if (velocityX === undefined || Math.abs(velocityX) < 0.05) {
      commitIndexFromOffset(event.nativeEvent.contentOffset.x);
    }
  };

  const scrollToIndex = (targetIndex: number) => {
    if (count < 2) return;
    const target = ((targetIndex % count) + count) % count;
    suppressHaptic.set(true);
    triggerHaptic();
    lastIndexRef.current = target;
    onIndexChange(target);
    scrollRef.current?.scrollTo({
      x: target * snapInterval,
      y: 0,
      animated: !reduceMotion,
    });
  };

  return (
    <View
      style={styles.wrapper}
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        if (nextWidth > 0 && nextWidth !== viewportWidth) {
          setViewportWidth(nextWidth);
        }
      }}>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        scrollEnabled={count > 1}
        showsHorizontalScrollIndicator={false}
        snapToInterval={count > 1 ? snapInterval : undefined}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        directionalLockEnabled
        nestedScrollEnabled
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleScrollEndDrag}
        contentContainerStyle={[styles.track, { paddingHorizontal: sideInset }]}>
        {quotes.map((item, itemIndex) => (
          <CarouselSlide
            key={item.id}
            quote={item}
            itemIndex={itemIndex}
            total={count}
            active={itemIndex === index}
            cardWidth={cardWidth}
            snapInterval={snapInterval}
            scrollX={scrollX}
            reduceMotion={reduceMotion}
            dateLabel={dateLabel}
            saved={isSaved(item.id)}
            onPress={() => (itemIndex === index ? scrollToIndex(index + 1) : scrollToIndex(itemIndex))}
            onToggleSave={() => onToggleSave(item)}
            onShare={() => onShare(item)}
            onCopy={() => onCopy(item)}
          />
        ))}
      </Animated.ScrollView>

      {count > 1 ? (
        <View style={styles.controls}>
          <IconButton icon="chevron-left" label="Previous quote" onPress={() => scrollToIndex(index - 1)} />
          <View style={styles.middle}>
            <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {quotes.map((item, dotIndex) => (
                <CarouselDot
                  key={item.id}
                  itemIndex={dotIndex}
                  snapInterval={snapInterval}
                  scrollX={scrollX}
                  accentColor={theme.accent}
                  borderColor={theme.border}
                />
              ))}
            </View>
            <ThemedText type="caption" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {index + 1} of {count} · tap or swipe the card
            </ThemedText>
          </View>
          <IconButton icon="next" label="Next quote" onPress={() => scrollToIndex(index + 1)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.one },
  track: {
    paddingTop: Spacing.one,
    paddingBottom: Spacing.three,
    gap: CARD_GAP,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
  },
  middle: { flex: 1, alignItems: 'center', gap: Spacing.one },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 6, borderRadius: Radius.pill },
});
