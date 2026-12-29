import * as Clipboard from 'expo-clipboard';
import { router, Stack, useFocusEffect, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { LoadErrorState } from '@/components/load-error-state';
import { QuoteCard } from '@/components/quotes/quote-card';
import { QuoteDeck } from '@/components/quotes/quote-deck';
import { QuoteNoteBox } from '@/components/quotes/quote-note-box';
import { QuoteSettingsSheet } from '@/components/quotes/quote-settings-sheet';
import { ThemedText } from '@/components/themed-text';
import { IconButton, KeyboardAvoider, Screen, SearchField, SkeletonList } from '@/components/ui';
import { getDailyQuotes, getQuoteById, type FinancialQuote, type QuoteTopic } from '@/constants/quotes';
import { Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/expense-context';
import { useToast } from '@/context/toast-context';
import { useNow } from '@/hooks/use-now';
import { reloadSavedQuotes, useSavedQuotes } from '@/hooks/use-saved-quotes';
import { getNotesStrict, saveQuoteNote } from '@/storage/notes-storage';
import type { Note } from '@/types/note';
import type { SavedQuote } from '@/types/saved-quote';
import { confirmAction, notify } from '@/utils/confirm';
import { triggerHaptic } from '@/utils/motion';
import { filterQuotes, savedOnLabel } from '@/utils/quote-browse';
import { noteForQuote } from '@/utils/quote-notes';
import { shareQuote } from '@/utils/quote-share';

/** One row in the list: a saved quote, which may have left the library since. */
type Row = {
  id: string;
  quote: string;
  author: string;
  topic?: QuoteTopic;
  meta?: string;
};

const DATE_LABEL = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Below this many saved quotes, a search box is more clutter than help. */
const SEARCH_FROM = 5;

function savedRow(entry: SavedQuote, now: Date): Row {
  return {
    id: entry.id,
    quote: entry.quote,
    author: entry.author,
    topic: getQuoteById(entry.id)?.topics[0],
    meta: savedOnLabel(entry.savedAt, now),
  };
}

/**
 * A short daily set to flip through and write about, then the reader's own
 * collection. The first card is the quote shown on the opening screen, the Home
 * cover and the morning notification. The whole library is never listed: that
 * would leave nothing to look forward to.
 */
export default function QuotesScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { quoteTopics } = usePreferences();
  const now = useNow(60_000);
  const { items: saved, status, isSaved, save, remove, restore } = useSavedQuotes();

  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const dayKey = now.toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const deck = useMemo(() => getDailyQuotes(now, quoteTopics), [dayKey, quoteTopics]);
  const [selection, setSelection] = useState({ dayKey, index: 0 });
  const cardIndex = selection.dayKey === dayKey ? selection.index : 0;
  const setCardIndex = useCallback(
    (nextIndex: number) => {
      setSelection({ dayKey, index: nextIndex });
    },
    [dayKey],
  );
  // A new day or fewer topics can leave a shorter deck than the card last shown.
  const current: FinancialQuote = deck[cardIndex] ?? deck[0];

  const [notes, setNotes] = useState<readonly Note[]>([]);
  const [notesLoadError, setNotesLoadError] = useState(false);
  /** Unsaved text per quote id, so flipping cards never loses what was typed. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const note = noteForQuote(notes, current.id);

  // Read again on every visit: the note may have been changed or deleted in Notes.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getNotesStrict()
        .then((rows) => {
          if (!cancelled) {
            setNotes(rows);
            setNotesLoadError(false);
          }
        })
        .catch((error) => {
          console.error('[cashtrack] Failed to read notes for quotes', error);
          if (!cancelled) setNotesLoadError(true);
        });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const saveNoteText = async (text: string) => {
    const { id } = current;
    setNotes(await saveQuoteNote(current, text));
    setDrafts(({ [id]: _saved, ...rest }) => rest);
    toast.show({ message: 'Saved in Notes', duration: 2500 });
  };

  const openNoteInEditor = (item: Note) => {
    const quoteId = current.id;
    const draft = drafts[quoteId];
    const hasUnsavedForCurrent = draft !== undefined && draft.trim() !== item.content.trim();
    const proceed = () => {
      setDrafts(({ [quoteId]: _dropped, ...rest }) => rest);
      router.push({ pathname: '/notes-edit', params: { id: item.id } });
    };
    if (hasUnsavedForCurrent) {
      confirmAction(
        'Open in Notes without saving?',
        'What you typed here has not been saved and will be discarded.',
        proceed,
        'Discard & open',
      );
      return;
    }
    proceed();
  };

  const hasUnsavedNote = Object.entries(drafts).some(
    ([id, text]) => text.trim() !== (noteForQuote(notes, id)?.content ?? '').trim(),
  );
  const [leaving, setLeaving] = useState(false);
  const pendingLeave = useRef<(() => void) | null>(null);
  usePreventRemove(hasUnsavedNote && !leaving, ({ repeat }) => {
    confirmAction(
      'Discard your note?',
      'What you wrote under a quote has not been saved.',
      () => {
        pendingLeave.current = repeat;
        setLeaving(true);
      },
      'Discard',
    );
  });
  useEffect(() => {
    if (leaving && pendingLeave.current) {
      const go = pendingLeave.current;
      pendingLeave.current = null;
      go();
    }
  }, [leaving]);

  const toggleSave = useCallback(
    async (row: Pick<Row, 'id' | 'quote' | 'author'>) => {
      triggerHaptic();
      try {
        if (isSaved(row.id)) {
          const removed = await remove(row.id);
          if (removed) {
            toast.show({
              message: 'Removed from saved quotes',
              actionLabel: 'Undo',
              onAction: () => {
                restore(removed).catch(() =>
                  notify('Could not undo', 'The quote could not be put back. Please save it again.'),
                );
              },
            });
          }
        } else {
          await save(row);
          toast.show({ message: 'Saved to your quotes', duration: 2500 });
        }
      } catch {
        notify('Could not save', 'Your saved quotes could not be updated. Please try again.');
      }
    },
    [isSaved, remove, restore, save, toast],
  );

  const copy = useCallback(
    async (row: Pick<Row, 'quote' | 'author'>) => {
      try {
        await Clipboard.setStringAsync(`“${row.quote}” — ${row.author}`);
        triggerHaptic();
        toast.show({ message: 'Quote copied', duration: 2000 });
      } catch {
        notify('Could not copy', 'The quote could not be copied. Please try again.');
      }
    },
    [toast],
  );

  const rows = useMemo<Row[]>(
    () => filterQuotes(saved, search).map((entry) => savedRow(entry, now)),
    // `now` only changes the "Saved 3 Nov" labels, once a minute at most.
    [saved, search, now],
  );

  const searching = search.trim().length > 0;
  const showSearch = saved.length >= SEARCH_FROM;
  const countLabel = `${searching ? `${rows.length} of ` : ''}${saved.length} saved · long press a quote to copy it`;

  const header = (
    <View style={styles.header}>
      <QuoteDeck
        quotes={deck}
        index={deck.indexOf(current)}
        onIndexChange={setCardIndex}
        dateLabel={DATE_LABEL.format(now)}
        isSaved={isSaved}
        onToggleSave={(quote) => void toggleSave(quote)}
        onShare={(quote) => void shareQuote(quote)}
        onCopy={(quote) => void copy(quote)}
      />

      <View style={styles.paddedHeader}>
        <QuoteNoteBox
          key={current.id}
          quote={current}
          note={note}
          draft={drafts[current.id]}
          loadError={notesLoadError}
          onChangeDraft={(text) => setDrafts((all) => ({ ...all, [current.id]: text }))}
          onSave={saveNoteText}
          onOpenNote={openNoteInEditor}
        />

        <ThemedText type="defaultBold" accessibilityRole="header">
          Saved quotes
        </ThemedText>

        {showSearch ? (
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Search saved quotes"
            label="Search saved quotes"
          />
        ) : null}

        {status === 'ready' && saved.length > 0 ? (
          <ThemedText type="caption" themeColor="textSecondary" accessibilityLiveRegion="polite">
            {countLabel}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );

  const empty =
    status === 'loading' || status === 'idle' ? (
      <SkeletonList rows={2} label="Loading your saved quotes" />
    ) : status === 'error' ? (
      <Card>
        <LoadErrorState
          title="Couldn't load your saved quotes"
          message="Your saved quotes couldn't be read just now. Nothing has been deleted."
          isRetrying={retrying}
          onRetry={async () => {
            setRetrying(true);
            await reloadSavedQuotes();
            setRetrying(false);
          }}
        />
      </Card>
    ) : searching ? (
      <Card>
        <EmptyState
          title="No matching quotes"
          message="Try a different word, or clear the search."
          icon="text-search"
        />
      </Card>
    ) : (
      <Card>
        <EmptyState
          title="No saved quotes yet"
          message="Tap Save on a quote above to keep it here. Five new cards arrive every day. Saved quotes stay on your phone and are included in backups."
          icon="heart-outline"
        />
      </Card>
    );

  return (
    <KeyboardAvoider>
      <Screen scroll={false} topInset={false} contentStyle={styles.screen}>
        <Stack.Screen
          options={{
            headerRight: () => (
              <IconButton
                icon="settings"
                label="Quote settings"
                onPress={() => {
                  triggerHaptic();
                  setSettingsOpen(true);
                }}
              />
            ),
          }}
        />

        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          style={styles.fill}
          contentContainerStyle={[styles.list, { paddingBottom: Spacing.four + insets.bottom }]}
          ListHeaderComponent={header}
          ListEmptyComponent={<View style={styles.padded}>{empty}</View>}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.padded}>
              <QuoteCard
                quote={item.quote}
                author={item.author}
                topic={item.topic}
                meta={item.meta}
                saved={isSaved(item.id)}
                onToggleSave={() => void toggleSave(item)}
                onShare={() => void shareQuote(item)}
                onCopy={() => void copy(item)}
              />
            </View>
          )}
        />

        <QuoteSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </Screen>
    </KeyboardAvoider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: 0 },
  header: { gap: Spacing.three, paddingBottom: Spacing.one },
  paddedHeader: { paddingHorizontal: Spacing.three, gap: Spacing.three },
  padded: { paddingHorizontal: Spacing.three },
  list: { gap: Spacing.two },
});
