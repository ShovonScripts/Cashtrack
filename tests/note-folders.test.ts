import assert from 'node:assert/strict';
import test from 'node:test';

import type { Note, NoteFolder } from '../src/types/note.ts';
import {
  addNoteFolder,
  ALL_NOTES,
  folderOfNote,
  notesInView,
  resolveNotesView,
  searchNotes,
  UNFILED_NOTES,
  unusedFolderSuggestions,
  updateNoteFolder,
} from '../src/utils/note-folders.ts';

const work: NoteFolder = { id: 'w', name: 'Work', icon: 'briefcase-outline', hue: 'slate' };
const home: NoteFolder = { id: 'h', name: 'Home', icon: 'home-outline', hue: 'rose' };
const folders = [work, home];

function note(id: string, folderId?: string | null, title = id): Note {
  return { id, title, content: '', color: 'default', updatedAt: '2026-12-28T10:00:00.000Z', folderId };
}

const ids = (notes: Note[]) => notes.map((item) => item.id);

test('a new folder is trimmed, and a blank, long or repeated name is refused', () => {
  const made = addNoteFolder(folders, { name: '  Ideas ', icon: 'star-outline', hue: 'blue' }, 'i');
  assert.ok(made.ok);
  assert.deepEqual(made.folder, { id: 'i', name: 'Ideas', icon: 'star-outline', hue: 'blue' });
  assert.deepEqual(made.folders.map((item) => item.id), ['w', 'h', 'i']);

  for (const name of ['   ', 'x'.repeat(25), ' work ']) {
    assert.equal(addNoteFolder(folders, { name, icon: 'star-outline', hue: 'blue' }).ok, false, name);
  }
});

test('a folder can keep its own name when edited, but not take another one', () => {
  const restyled = updateNoteFolder(folders, 'w', { ...work, hue: 'violet' });
  assert.ok(restyled.ok);
  assert.equal(restyled.folders[0].hue, 'violet');
  assert.equal(updateNoteFolder(folders, 'w', { ...work, name: 'HOME' }).ok, false);
  assert.equal(updateNoteFolder(folders, 'gone', work).ok, false);
});

test('each note shows in exactly one folder, and old notes are unfiled', () => {
  const notes = [note('a', 'w'), note('b', 'h'), note('c', null), note('old')];
  assert.deepEqual(ids(notesInView(notes, ALL_NOTES, folders)), ['a', 'b', 'c', 'old']);
  assert.deepEqual(ids(notesInView(notes, 'w', folders)), ['a']);
  assert.deepEqual(ids(notesInView(notes, UNFILED_NOTES, folders)), ['c', 'old']);
});

test('deleting a folder leaves its notes unfiled, never lost', () => {
  const notes = [note('a', 'w'), note('b', 'h')];
  const left = [home];
  assert.equal(folderOfNote(notes[0], left), undefined);
  assert.deepEqual(ids(notesInView(notes, UNFILED_NOTES, left)), ['a']);
  assert.equal(resolveNotesView('w', notes, left), ALL_NOTES);
});

test('the unfiled view closes once nothing is left in it', () => {
  assert.equal(resolveNotesView(UNFILED_NOTES, [note('c')], folders), UNFILED_NOTES);
  assert.equal(resolveNotesView(UNFILED_NOTES, [note('a', 'w')], folders), ALL_NOTES);
  assert.equal(resolveNotesView(UNFILED_NOTES, [note('c')], []), ALL_NOTES);
});

test('search ignores case, and used suggestions are not offered again', () => {
  assert.deepEqual(ids(searchNotes([note('a', null, 'Milk list'), note('b', null, 'Rent')], ' MILK ')), ['a']);
  assert.equal(unusedFolderSuggestions(folders).some((item) => item.name === 'Work'), false);
});
