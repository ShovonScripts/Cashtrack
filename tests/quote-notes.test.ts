import assert from 'node:assert/strict';
import test from 'node:test';

import type { Note } from '../src/types/note.ts';
import { searchNotes } from '../src/utils/note-folders.ts';
import { createNoteId, noteForQuote, upsertQuoteNote } from '../src/utils/quote-notes.ts';

const quote = { id: 'q1', quote: 'Win the day in front of you.', author: 'CashTrack' };
const other: Note = { id: 'n', title: 'Milk', content: '', color: 'default', updatedAt: '2026-12-01T00:00:00.000Z' };

test('a note under a quote is added to Notes with the quote', () => {
  const notes = upsertQuoteNote([other], quote, '  Start with one call ', new Date('2026-12-28T10:00:00.000Z'));
  assert.equal(notes.length, 2);
  assert.equal(notes[0].content, 'Start with one call');
  assert.deepEqual(notes[0].quote, quote);
  assert.equal(notes[1], other);
  assert.deepEqual(searchNotes(notes, 'win the day'), [notes[0]]);
});

test('writing again changes the same note and keeps its title, colour and folder', () => {
  const first: Note = { ...other, id: 'x', title: 'Mine', content: 'Old', color: 'blue', folderId: 'f1', quote };
  const notes = upsertQuoteNote([other, first], quote, 'New', new Date('2026-12-28T10:00:00.000Z'));
  assert.equal(notes.length, 2);
  assert.deepEqual(notes[1], { ...first, content: 'New', updatedAt: '2026-12-28T10:00:00.000Z' });
  assert.equal(noteForQuote(notes, 'q2'), undefined);
});

test('two notes created in the same millisecond receive distinct ids', () => {
  const now = new Date('2026-12-28T10:00:00.000Z');
  const firstId = createNoteId(now.getTime(), () => 0.1);
  const secondId = createNoteId(now.getTime(), () => 0.1);
  assert.notEqual(firstId, secondId);
});
