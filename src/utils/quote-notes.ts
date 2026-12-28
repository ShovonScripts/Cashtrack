/**
 * Notes written under a quote. Free of React Native and `@/` imports so they
 * run under the node test runner.
 */
import type { Note, NoteQuote } from '../types/note.ts';

let noteIdCounter = 0;

/** Creates a unique note id even when two notes are saved in the same millisecond. */
export function createNoteId(now: number = Date.now(), random: () => number = Math.random): string {
  noteIdCounter += 1;
  return `note-${now}-${noteIdCounter}-${random().toString(36).slice(2, 6)}`;
}

/** The note written about a quote, if there is one. Each quote has one note at most. */
export function noteForQuote(notes: readonly Note[], quoteId: string): Note | undefined {
  return notes.find((note) => note.quote?.id === quoteId);
}

/**
 * Adds the note for a quote, or rewrites the one it already has. A rewrite
 * keeps the title, colour and folder chosen for it in Notes.
 */
export function upsertQuoteNote(
  notes: readonly Note[],
  quote: NoteQuote,
  content: string,
  now: Date = new Date(),
): Note[] {
  const text = content.trim();
  const updatedAt = now.toISOString();
  const existing = noteForQuote(notes, quote.id);
  if (existing) {
    return notes.map((note) => (note === existing ? { ...note, content: text, updatedAt } : note));
  }
  const reference: NoteQuote = { id: quote.id, quote: quote.quote, author: quote.author };
  return [
    { id: createNoteId(now.getTime()), title: '', content: text, color: 'default', updatedAt, folderId: null, quote: reference },
    ...notes,
  ];
}
