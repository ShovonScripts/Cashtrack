import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { LoadErrorState } from '@/components/load-error-state';
import { NoteCard } from '@/components/notes/note-card';
import { NoteFolderSheet } from '@/components/notes/note-folder-sheet';
import { NoteFolderStrip } from '@/components/notes/note-folder-strip';
import { ThemedText } from '@/components/themed-text';
import { IconButton, Screen, SearchField, SkeletonList } from '@/components/ui';
import { MinTouchTarget, Spacing } from '@/constants/theme';
import { getNoteFoldersStrict, getNotesStrict } from '@/storage/notes-storage';
import type { Note, NoteFolder } from '@/types/note';
import { triggerHaptic } from '@/utils/motion';
import { ALL_NOTES, folderOfNote, notesInView, resolveNotesView, searchNotes } from '@/utils/note-folders';

export default function NotesIndexScreen() {
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<Note[] | null>(null);
  /** Null until read, or when they cannot be: notes still show, just without folders. */
  const [folders, setFolders] = useState<NoteFolder[] | null>(null);
  const [chosenView, setChosenView] = useState(ALL_NOTES);
  const [sheet, setSheet] = useState<{ visible: boolean; key: number; folder?: NoteFolder }>({ visible: false, key: 0 });
  const [loadFailed, setLoadFailed] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [search, setSearch] = useState('');
  const [isGrid, setIsGrid] = useState(true);

  const loadNotes = useCallback(async () => {
    try {
      const [nextNotes, nextFolders] = await Promise.all([getNotesStrict(), getNoteFoldersStrict().catch(() => null)]);
      setNotes(nextNotes);
      setFolders(nextFolders);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadNotes();
    }, [loadNotes]),
  );

  const query = search.trim();
  const all = notes ?? [];
  const folderList = folders ?? [];
  const view = resolveNotesView(chosenView, all, folderList);
  const openFolder = folderList.find((folder) => folder.id === view);
  const inView = notesInView(all, view, folderList);
  const filtered = searchNotes(inView, query);
  type GridItem = Note | { id: string; __spacer: true };
  const listData: GridItem[] =
    isGrid && filtered.length % 2 === 1 ? [...filtered, { id: '__grid-spacer__', __spacer: true }] : filtered;
  const viewTitle = openFolder?.name ?? (view === ALL_NOTES ? 'All notes' : 'Unfiled');

  const openNew = () => {
    triggerHaptic();
    router.push({ pathname: '/notes-add', params: openFolder ? { folder: openFolder.id } : {} });
  };

  const openSheet = (folder?: NoteFolder) =>
    setSheet((current) => ({ visible: true, key: current.key + 1, folder }));

  const emptyContent =
    notes === null && !loadFailed ? (
      <SkeletonList rows={3} label="Loading your notes" />
    ) : loadFailed ? (
      <Card>
        <LoadErrorState
          title="Couldn't load your notes"
          message="Your notes couldn't be read just now. Nothing has been deleted."
          isRetrying={isRetrying}
          onRetry={async () => {
            setIsRetrying(true);
            await loadNotes();
            setIsRetrying(false);
          }}
        />
      </Card>
    ) : (
      <Card>
        <EmptyState
          title={query && all.length > 0 ? 'No matching notes' : openFolder ? `Nothing in ${openFolder.name} yet` : 'No notes yet'}
          message={
            query && all.length > 0
              ? view === ALL_NOTES
                ? 'Try a different word, or clear the search.'
                : `This search only looked in ${viewTitle}.`
              : openFolder
                ? 'Write a note here, or open another note and choose this folder.'
                : 'Jot down shopping lists, plans or anything you want to remember.'
          }
          icon="file-document-outline"
          actionLabel={query && all.length > 0 ? (view === ALL_NOTES ? undefined : 'Search all notes') : 'Write a note'}
          onAction={query && all.length > 0 ? () => setChosenView(ALL_NOTES) : openNew}
        />
      </Card>
    );

  return (
    <Screen scroll={false} topInset={false} contentStyle={styles.fill}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <IconButton
                icon={isGrid ? 'view-list-outline' : 'view-grid-outline'}
                label={isGrid ? 'Show as list' : 'Show as grid'}
                onPress={() => {
                  triggerHaptic();
                  setIsGrid((g) => !g);
                }}
              />
              <IconButton icon="add" label="New note" onPress={openNew} />
            </View>
          ),
        }}
      />

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder={view === ALL_NOTES ? 'Search notes' : `Search in ${viewTitle}`}
        label={view === ALL_NOTES ? 'Search notes' : `Search in ${viewTitle}`}
      />

      {/* Outside the list, so switching between grid and list never resets the row's position. */}
      {notes && folders ? (
        <View>
          <NoteFolderStrip
            folders={folders}
            notes={notes}
            view={view}
            onSelect={setChosenView}
            onEdit={openSheet}
            onCreate={() => openSheet()}
          />
        </View>
      ) : null}

      {notes ? (
        <View style={styles.viewHeader}>
          <View style={styles.viewCopy}>
            <ThemedText type="defaultBold" accessibilityRole="header" numberOfLines={1}>
              {viewTitle}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {query ? `${filtered.length} of ${inView.length}` : inView.length} note{inView.length === 1 ? '' : 's'}
            </ThemedText>
          </View>
          {openFolder ? (
            <IconButton icon="edit" label={`Edit folder ${openFolder.name}`} onPress={() => openSheet(openFolder)} />
          ) : null}
        </View>
      ) : null}

      <FlatList
        key={isGrid ? 'grid' : 'list'}
        data={listData}
        keyExtractor={(item) => item.id}
        numColumns={isGrid ? 2 : 1}
        columnWrapperStyle={isGrid ? styles.row : undefined}
        style={styles.fill}
        contentContainerStyle={[styles.list, { paddingBottom: Spacing.four + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={emptyContent}
        renderItem={({ item }) =>
          '__spacer' in item ? (
            <View style={styles.spacer} />
          ) : (
            <NoteCard
              note={item}
              compact={isGrid}
              folder={view === ALL_NOTES ? folderOfNote(item, folderList) : undefined}
              onPress={() => {
                triggerHaptic();
                router.push({ pathname: '/notes-edit', params: { id: item.id } });
              }}
            />
          )
        }
      />

      <NoteFolderSheet
        key={sheet.key}
        visible={sheet.visible}
        onClose={() => setSheet((current) => ({ ...current, visible: false }))}
        folders={folderList}
        folder={sheet.folder}
        noteCount={sheet.folder ? notesInView(all, sheet.folder.id, folderList).length : 0}
        onSaved={(folder) => {
          setChosenView(folder.id);
          void loadNotes();
        }}
        onDeleted={() => {
          setChosenView(ALL_NOTES);
          void loadNotes();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  // A fixed height, so the list does not jump when a folder shows its edit button.
  viewHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: MinTouchTarget },
  viewCopy: { flex: 1, gap: Spacing.half },
  list: { gap: Spacing.two },
  row: { gap: Spacing.two },
  spacer: { flex: 1 },
});
