export type NoteColor = 'default' | 'red' | 'blue' | 'green' | 'yellow' | 'purple';

/** The quote a note was written about. A copy, so it stays even if the quote leaves the library. */
export type NoteQuote = {
  id: string;
  quote: string;
  author: string;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  updatedAt: string;
  /** The folder it is kept in. Absent, null or an unknown id all mean "Unfiled". */
  folderId?: string | null;
  /** Set when the note was written under a quote on the Quotes page. */
  quote?: NoteQuote;
};

/** A section of Notes the person makes. A note sits in one folder at most. */
export type NoteFolder = {
  /** Stable id. Notes point at it, so a rename never orphans them. */
  id: string;
  name: string;
  /** MaterialCommunityIcons glyph name. */
  icon: string;
  /** A `NoteFolderHue` key; the screen turns it into a colour. */
  hue: string;
};
