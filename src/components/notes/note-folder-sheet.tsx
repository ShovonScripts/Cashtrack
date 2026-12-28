import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { folderColor, folderGlyph } from '@/components/notes/note-folder-style';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, FormField, Icon, Sheet } from '@/components/ui';
import { MinTouchTarget, Radius, Spacing, withAlpha } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import { deleteNoteFolder, saveNoteFolder } from '@/storage/notes-storage';
import type { NoteFolder } from '@/types/note';
import { confirmDelete, notify } from '@/utils/confirm';
import { triggerHaptic } from '@/utils/motion';
import {
  emptyFolderDraft,
  NOTE_FOLDER_HUES,
  NOTE_FOLDER_ICONS,
  NOTE_FOLDER_NAME_LIMIT,
  unusedFolderSuggestions,
  type NoteFolderDraft,
} from '@/utils/note-folders';

type NoteFolderSheetProps = {
  visible: boolean;
  onClose: () => void;
  folders: readonly NoteFolder[];
  /** The folder to change. Leave out to make a new one. */
  folder?: NoteFolder;
  /** Notes inside `folder`, for the delete message. */
  noteCount?: number;
  onSaved: (folder: NoteFolder) => void;
  onDeleted?: () => void;
};

/**
 * Make, rename, restyle or delete a note folder. Give it a new `key` each time
 * it opens, so it always starts from the folder it was opened for.
 */
export function NoteFolderSheet({
  visible,
  onClose,
  folders,
  folder,
  noteCount = 0,
  onSaved,
  onDeleted,
}: NoteFolderSheetProps) {
  const theme = useTheme();
  const isDark = useIsDark();
  const [draft, setDraft] = useState<NoteFolderDraft>(() => folder ?? emptyFolderDraft(folders));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const color = folderColor(draft.hue);
  const suggestions = folder ? [] : unusedFolderSuggestions(folders);
  const change = (next: Partial<NoteFolderDraft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setError('');
  };

  const save = async () => {
    if (busy) return;
    triggerHaptic();
    setBusy(true);
    try {
      const result = await saveNoteFolder(draft, folder?.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(result.folder);
      onClose();
    } catch {
      setError('The folder could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const askDelete = () => {
    if (!folder) return;
    confirmDelete(
      `Delete "${folder.name}"?`,
      noteCount > 0
        ? `Its ${noteCount} ${noteCount === 1 ? 'note' : 'notes'} will move to Unfiled. No notes are deleted.`
        : 'This folder is empty.',
      async () => {
        try {
          await deleteNoteFolder(folder.id);
          onDeleted?.();
          onClose();
        } catch {
          notify('Could not delete folder', 'Your folders could not be changed. Please try again.');
        }
      },
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={folder ? 'Edit folder' : 'New folder'}>
      <FormField
        label="Name"
        value={draft.name}
        onChangeText={(name) => change({ name })}
        placeholder="e.g. Work, Recipes"
        maxLength={NOTE_FOLDER_NAME_LIMIT}
        error={error || undefined}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />

      {suggestions.length > 0 ? (
        <View style={styles.wrap}>
          {suggestions.map((item) => (
            <Chip
              key={item.name}
              label={item.name}
              accessibilityLabel={`Use ${item.name}`}
              selected={draft.name === item.name}
              onPress={() => {
                triggerHaptic();
                change(item);
              }}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.field}>
        <ThemedText type="smallBold">Icon</ThemedText>
        <View accessibilityRole="radiogroup" accessibilityLabel="Folder icon" style={styles.wrap}>
          {NOTE_FOLDER_ICONS.map((option) => {
            const selected = draft.icon === option.icon;
            return (
              <Pressable
                key={option.icon}
                onPress={() => {
                  triggerHaptic();
                  change({ icon: option.icon });
                }}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: selected }}
                style={[
                  styles.option,
                  {
                    backgroundColor: selected ? withAlpha(color, isDark ? 0.18 : 0.12) : theme.cardMuted,
                    borderColor: selected ? color : theme.border,
                  },
                ]}>
                <Icon name={folderGlyph(option.icon)} size="lg" color={selected ? color : theme.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">Colour</ThemedText>
        <View accessibilityRole="radiogroup" accessibilityLabel="Folder colour" style={styles.wrap}>
          {NOTE_FOLDER_HUES.map((hue) => {
            const selected = draft.hue === hue;
            return (
              <Pressable
                key={hue}
                onPress={() => {
                  triggerHaptic();
                  change({ hue });
                }}
                accessibilityRole="radio"
                accessibilityLabel={hue}
                accessibilityState={{ checked: selected }}
                style={styles.swatchTarget}>
                <View style={[styles.swatch, { backgroundColor: folderColor(hue) }]}>
                  {selected ? <Icon name="check" size="sm" color={theme.onBrand} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button
        label={folder ? 'Save changes' : 'Create folder'}
        onPress={() => void save()}
        disabled={draft.name.trim() === ''}
        loading={busy}
      />
      {folder ? <Button label="Delete folder" variant="danger" onPress={askDelete} disabled={busy} /> : null}
    </Sheet>
  );
}

const SWATCH = 32;

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  option: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    borderRadius: Radius.medium,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchTarget: { width: MinTouchTarget, height: MinTouchTarget, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
});
