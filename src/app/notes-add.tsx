import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { NoteEditor } from '@/components/notes/note-editor';
import { Screen, SkeletonList } from '@/components/ui';
import { getNoteFoldersStrict, saveNote } from '@/storage/notes-storage';
import type { NoteFolder } from '@/types/note';
import { createNoteId } from '@/utils/quote-notes';

export default function AddNoteScreen() {
  // Set when the note is started from inside a folder.
  const { folder } = useLocalSearchParams<{ folder?: string }>();
  const [folders, setFolders] = useState<NoteFolder[] | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    getNoteFoldersStrict()
      .catch(() => null)
      .then((rows) => {
        if (!cancelled) setFolders(rows);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (folders === undefined) {
    return (
      <Screen topInset={false}>
        <Stack.Screen options={{ title: 'New Note' }} />
        <SkeletonList rows={3} label="Opening a new note" />
      </Screen>
    );
  }

  return (
    <NoteEditor
      screenTitle="New Note"
      submitLabel="Save note"
      initialValues={{ title: '', content: '', color: 'default', folderId: folder ?? null }}
      folders={folders}
      onCancel={() => router.back()}
      onSave={async ({ title, content, color, folderId }) => {
        // Nothing written: leave without creating an empty note.
        if (title || content) {
          await saveNote({
            id: createNoteId(),
            title,
            content,
            color,
            folderId,
            updatedAt: new Date().toISOString(),
          });
        }
        router.back();
      }}
    />
  );
}
