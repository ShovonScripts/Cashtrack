import { ScrollView, StyleSheet, View } from 'react-native';

import { folderColor, folderGlyph } from '@/components/notes/note-folder-style';
import { ActionTile } from '@/components/ui';
import { FeatureColors, Spacing } from '@/constants/theme';
import type { Note, NoteFolder } from '@/types/note';
import { triggerHaptic } from '@/utils/motion';
import { ALL_NOTES, notesInView, UNFILED_NOTES } from '@/utils/note-folders';

type NoteFolderStripProps = {
  folders: readonly NoteFolder[];
  notes: readonly Note[];
  /** `ALL_NOTES`, `UNFILED_NOTES` or a folder id. */
  view: string;
  onSelect: (view: string) => void;
  onEdit: (folder: NoteFolder) => void;
  onCreate: () => void;
};

const TILE_WIDTH = 84;

/** Folders as the same tiles Home uses for its shortcuts, in one row that scrolls sideways. */
export function NoteFolderStrip({ folders, notes, view, onSelect, onEdit, onCreate }: NoteFolderStripProps) {
  const unfiled = notesInView(notes, UNFILED_NOTES, folders).length;
  const spoken = (name: string, count: number) => `${name}, ${count} ${count === 1 ? 'note' : 'notes'}`;
  const select = (next: string) => {
    triggerHaptic();
    onSelect(next);
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}>
      <View style={styles.tile}>
        <ActionTile
          label="All"
          icon="note-text-outline"
          color={FeatureColors.teal}
          count={notes.length}
          selected={view === ALL_NOTES}
          accessibilityLabel={spoken('All notes', notes.length)}
          onPress={() => select(ALL_NOTES)}
        />
      </View>
      {folders.map((folder) => {
        const count = notesInView(notes, folder.id, folders).length;
        return (
          <View key={folder.id} style={styles.tile}>
            <ActionTile
              label={folder.name}
              icon={folderGlyph(folder.icon)}
              color={folderColor(folder.hue)}
              count={count}
              selected={view === folder.id}
              accessibilityLabel={spoken(folder.name, count)}
              onPress={() => select(folder.id)}
              onLongPress={() => {
                triggerHaptic();
                onEdit(folder);
              }}
            />
          </View>
        );
      })}
      {folders.length > 0 && unfiled > 0 ? (
        <View style={styles.tile}>
          <ActionTile
            label="Unfiled"
            icon="inbox-outline"
            color={FeatureColors.gray}
            count={unfiled}
            selected={view === UNFILED_NOTES}
            accessibilityLabel={spoken('Unfiled', unfiled)}
            onPress={() => select(UNFILED_NOTES)}
          />
        </View>
      ) : null}
      <View style={styles.tile}>
        <ActionTile
          label="New"
          icon="folder-plus-outline"
          accessibilityLabel="Make a new folder"
          onPress={() => {
            triggerHaptic();
            onCreate();
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The vertical padding keeps the tiles' soft shadow from being cut off.
  row: { gap: Spacing.two, paddingVertical: Spacing.one, paddingHorizontal: Spacing.half },
  tile: { width: TILE_WIDTH },
});
