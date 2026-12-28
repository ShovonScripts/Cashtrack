/**
 * Note folder rules. Free of React Native and `@/` imports so they run under
 * the node test runner.
 */
import type { Note, NoteFolder } from '../types/note.ts';

/** Longest name that still reads on a folder tile. */
export const NOTE_FOLDER_NAME_LIMIT = 24;

/** `FeatureColors` keys that keep 3:1 on a tinted icon badge in light and dark. */
export const NOTE_FOLDER_HUES = ['blue', 'rose', 'bronze', 'emerald', 'violet', 'crimson', 'sky', 'slate'] as const;
export type NoteFolderHue = (typeof NOTE_FOLDER_HUES)[number];

export const NOTE_FOLDER_ICONS = [
  { icon: 'folder-outline', label: 'Folder' },
  { icon: 'account-outline', label: 'Person' },
  { icon: 'briefcase-outline', label: 'Briefcase' },
  { icon: 'cart-outline', label: 'Shopping cart' },
  { icon: 'cash-multiple', label: 'Money' },
  { icon: 'lightbulb-outline', label: 'Light bulb' },
  { icon: 'school-outline', label: 'School' },
  { icon: 'home-outline', label: 'Home' },
  { icon: 'heart-outline', label: 'Heart' },
  { icon: 'airplane', label: 'Travel' },
  { icon: 'book-open-variant', label: 'Book' },
  { icon: 'star-outline', label: 'Star' },
] as const;

export type NoteFolderDraft = Omit<NoteFolder, 'id'>;

/** One-tap starting points. Nothing is created until the person saves. */
export const NOTE_FOLDER_SUGGESTIONS: readonly NoteFolderDraft[] = [
  { name: 'Personal', icon: 'account-outline', hue: 'blue' },
  { name: 'Work', icon: 'briefcase-outline', hue: 'slate' },
  { name: 'Shopping', icon: 'cart-outline', hue: 'bronze' },
  { name: 'Money', icon: 'cash-multiple', hue: 'emerald' },
  { name: 'Ideas', icon: 'lightbulb-outline', hue: 'violet' },
  { name: 'Study', icon: 'school-outline', hue: 'sky' },
  { name: 'Family', icon: 'home-outline', hue: 'rose' },
];

export type FolderChange =
  | { ok: true; folders: NoteFolder[]; folder: NoteFolder }
  | { ok: false; error: string };

export function createNoteFolderId(now: number = Date.now(), random: () => number = Math.random): string {
  return `note-folder-${now}-${random().toString(36).slice(2, 8)}`;
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function checkName(folders: readonly NoteFolder[], name: string, exceptId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Give the folder a name.';
  if (trimmed.length > NOTE_FOLDER_NAME_LIMIT) return `Keep the name to ${NOTE_FOLDER_NAME_LIMIT} characters.`;
  const clash = folders.some((folder) => folder.id !== exceptId && sameName(folder.name, trimmed));
  return clash ? 'There is already a folder with that name.' : null;
}

/** A blank draft in the next colour, so folders are easy to tell apart. */
export function emptyFolderDraft(folders: readonly NoteFolder[]): NoteFolderDraft {
  return { name: '', icon: NOTE_FOLDER_ICONS[0].icon, hue: NOTE_FOLDER_HUES[folders.length % NOTE_FOLDER_HUES.length] };
}

/** Suggestions whose name is not taken yet. */
export function unusedFolderSuggestions(folders: readonly NoteFolder[]): NoteFolderDraft[] {
  return NOTE_FOLDER_SUGGESTIONS.filter((item) => !folders.some((folder) => sameName(folder.name, item.name)));
}

export function addNoteFolder(
  folders: readonly NoteFolder[],
  draft: NoteFolderDraft,
  id: string = createNoteFolderId(),
): FolderChange {
  const error = checkName(folders, draft.name);
  if (error) return { ok: false, error };
  const folder: NoteFolder = { id, name: draft.name.trim(), icon: draft.icon, hue: draft.hue };
  return { ok: true, folders: [...folders, folder], folder };
}

export function updateNoteFolder(folders: readonly NoteFolder[], id: string, draft: NoteFolderDraft): FolderChange {
  if (!folders.some((folder) => folder.id === id)) return { ok: false, error: 'That folder no longer exists.' };
  const error = checkName(folders, draft.name, id);
  if (error) return { ok: false, error };
  const folder: NoteFolder = { id, name: draft.name.trim(), icon: draft.icon, hue: draft.hue };
  return { ok: true, folders: folders.map((item) => (item.id === id ? folder : item)), folder };
}

/**
 * The folder a note is in, or undefined when it is unfiled. A deleted folder's
 * notes keep its id, which matches nothing, so deleting a folder is one write
 * that can never lose or half-move a note.
 */
export function folderOfNote(note: Pick<Note, 'folderId'>, folders: readonly NoteFolder[]): NoteFolder | undefined {
  return note.folderId ? folders.find((folder) => folder.id === note.folderId) : undefined;
}

export const ALL_NOTES = 'all';
export const UNFILED_NOTES = 'unfiled';

/** Notes in one view: `ALL_NOTES`, `UNFILED_NOTES` or a folder id. */
export function notesInView(notes: readonly Note[], view: string, folders: readonly NoteFolder[]): Note[] {
  if (view === ALL_NOTES) return [...notes];
  return notes.filter((note) => (folderOfNote(note, folders)?.id ?? UNFILED_NOTES) === view);
}

/** Falls back to every note when the folder being viewed is gone. */
export function resolveNotesView(view: string, notes: readonly Note[], folders: readonly NoteFolder[]): string {
  if (view === UNFILED_NOTES) {
    return folders.length > 0 && notesInView(notes, UNFILED_NOTES, folders).length > 0 ? view : ALL_NOTES;
  }
  return folders.some((folder) => folder.id === view) ? view : ALL_NOTES;
}

export function searchNotes(notes: readonly Note[], query: string): Note[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...notes];
  return notes.filter((note) =>
    [note.title, note.content, note.quote?.quote, note.quote?.author].some((text) => text?.toLowerCase().includes(needle)),
  );
}
