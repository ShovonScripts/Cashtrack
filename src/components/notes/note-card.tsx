import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { folderGlyph } from '@/components/notes/note-folder-style';
import { noteTint } from '@/components/notes/note-tint';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui';
import { PressFeedback, Spacing } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import type { Note, NoteFolder } from '@/types/note';

type NoteCardProps = {
  note: Note;
  /** Grid tiles show more lines of the note and share the row. */
  compact: boolean;
  /** Names the note's folder, for lists that mix folders. */
  folder?: NoteFolder;
  onPress: () => void;
};

/** One note in the Notes list or grid. */
export function NoteCard({ note, compact, folder, onPress }: NoteCardProps) {
  const theme = useTheme();
  const isDark = useIsDark();
  const { fill, edge } = noteTint(note.color, theme, isDark, 'card');
  const date = new Date(note.updatedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        note.title ? `Edit note: ${note.title}` : note.quote ? `Edit note on the quote: ${note.quote.quote}` : 'Edit note'
      }
      accessibilityHint={`${folder ? `In ${folder.name}. ` : ''}Last edited ${date}`}
      style={({ pressed }) => [styles.wrapper, pressed && PressFeedback]}>
      <Card style={[styles.card, { backgroundColor: fill, borderColor: edge }]}>
        {note.title ? (
          <ThemedText type="defaultBold" numberOfLines={2}>
            {note.title}
          </ThemedText>
        ) : null}
        {note.content ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={compact ? 5 : 3} style={styles.body}>
            {note.content}
          </ThemedText>
        ) : !note.title && !note.quote ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={compact ? 5 : 3} style={styles.body}>
            Empty note
          </ThemedText>
        ) : (
          <View style={styles.body} />
        )}
        {note.quote ? (
          <View style={[styles.quote, { borderStartColor: theme.accent }]}>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2} style={styles.quoteText}>
              “{note.quote.quote}” {note.quote.author}
            </ThemedText>
          </View>
        ) : null}
        {folder ? (
          <View style={styles.folder}>
            <Icon name={folderGlyph(folder.icon)} size="sm" color={theme.textSecondary} />
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.folderName}>
              {folder.name}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="caption" themeColor="textSecondary">
          {date}
        </ThemedText>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  card: { flex: 1, gap: Spacing.one, minHeight: 140 },
  body: { flex: 1 },
  folder: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  quote: { borderStartWidth: 2, paddingStart: Spacing.two },
  quoteText: { fontStyle: 'italic' },
  folderName: { flexShrink: 1 },
});
