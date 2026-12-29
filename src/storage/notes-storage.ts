import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Note, NoteFolder, NoteQuote } from '@/types/note';
import { mutateJsonArray, objectRows, readJsonArray } from '@/storage/json-collection';
import { addNoteFolder, updateNoteFolder, type FolderChange, type NoteFolderDraft } from '@/utils/note-folders';
import { upsertQuoteNote } from '@/utils/quote-notes';

export const NOTES_STORAGE_KEY = '@cashtrack_google_keep_notes';
export const NOTE_FOLDERS_STORAGE_KEY = '@cashtrack/note-folders';

const noteRows = objectRows<Note>('note');
const folderRows = objectRows<NoteFolder>('note folder');

/**
 * Read-only access for screens. A corrupt payload is reported as empty so the
 * UI can still render, but mutators below read strictly and abort instead of
 * overwriting the user's notes with an empty list.
 */
export async function getNotes(): Promise<Note[]> {
  try {
    return await readJsonArray(AsyncStorage, NOTES_STORAGE_KEY, 'notes', noteRows);
  } catch (error) {
    console.error('[cashtrack] Failed to read notes', error);
    return [];
  }
}

/**
 * Strict read for backups: a corrupt payload throws instead of looking like an
 * empty list, so a backup can never silently omit every note.
 */
export async function getNotesStrict(): Promise<Note[]> {
  return readJsonArray(AsyncStorage, NOTES_STORAGE_KEY, 'notes', noteRows);
}

export async function saveNote(note: Note): Promise<void> {
  await mutateJsonArray(AsyncStorage, NOTES_STORAGE_KEY, 'notes', noteRows, (notes) => {
    const index = notes.findIndex((n) => n.id === note.id);
    if (index >= 0) {
      const updated = [...notes];
      updated[index] = note;
      return updated;
    }
    return [note, ...notes];
  });
}

/** Saves what was written under a quote. Returns every note, so the page can show the result. */
export function saveQuoteNote(quote: NoteQuote, content: string): Promise<Note[]> {
  return mutateJsonArray(AsyncStorage, NOTES_STORAGE_KEY, 'notes', noteRows, (notes) =>
    upsertQuoteNote(notes, quote, content)
  );
}

export async function deleteNote(id: string): Promise<void> {
  await mutateJsonArray(AsyncStorage, NOTES_STORAGE_KEY, 'notes', noteRows, (notes) =>
    notes.filter((n) => n.id !== id)
  );
}

/** Overwrites the note collection. Used when restoring a full backup. */
export async function replaceNotes(notes: Note[]): Promise<void> {
  await AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
}

/** Strict read: a corrupt payload throws instead of looking like "no folders". */
export function getNoteFoldersStrict(): Promise<NoteFolder[]> {
  return readJsonArray(AsyncStorage, NOTE_FOLDERS_STORAGE_KEY, 'note folders', folderRows);
}

function mutateNoteFolders(mutate: (rows: NoteFolder[]) => NoteFolder[]): Promise<NoteFolder[]> {
  return mutateJsonArray(AsyncStorage, NOTE_FOLDERS_STORAGE_KEY, 'note folders', folderRows, mutate);
}

/** Creates a folder, or changes the one with `id`. Checked against what is stored, not what is on screen. */
export async function saveNoteFolder(draft: NoteFolderDraft, id?: string): Promise<FolderChange> {
  let change: FolderChange = { ok: false, error: 'The folder could not be saved.' };
  await mutateNoteFolders((rows) => {
    change = id ? updateNoteFolder(rows, id, draft) : addNoteFolder(rows, draft);
    return change.ok ? change.folders : rows;
  });
  return change;
}

/** Deletes the folder only. Its notes stay and read as unfiled. */
export async function deleteNoteFolder(id: string): Promise<void> {
  await mutateNoteFolders((rows) => rows.filter((folder) => folder.id !== id));
}

/** Overwrites the folder collection. Used when restoring a full backup. */
export async function replaceNoteFolders(folders: NoteFolder[]): Promise<void> {
  await AsyncStorage.setItem(NOTE_FOLDERS_STORAGE_KEY, JSON.stringify(folders));
}

/** Removes every note and note folder. Used by the full "reset all data" flow. */
export async function clearNotes(): Promise<void> {
  await AsyncStorage.multiRemove([NOTES_STORAGE_KEY, NOTE_FOLDERS_STORAGE_KEY]);
}
