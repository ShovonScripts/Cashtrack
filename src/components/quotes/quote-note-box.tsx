import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Button, FormField } from '@/components/ui';
import type { FinancialQuote } from '@/constants/quotes';
import { Spacing } from '@/constants/theme';
import type { Note } from '@/types/note';
import { triggerHaptic } from '@/utils/motion';

type QuoteNoteBoxProps = {
  quote: FinancialQuote;
  /** The note already in Notes for this quote. */
  note?: Note;
  /** Text typed but not saved yet; undefined when nothing has been typed. */
  draft?: string;
  /** True when saved notes could not be read from storage. */
  loadError?: boolean;
  onChangeDraft: (text: string) => void;
  /** Throw to keep the text and show an error. */
  onSave: (text: string) => Promise<void>;
  onOpenNote: (note: Note) => void;
};

/** A place to write about the quote on show. What is saved here is a normal note that carries the quote. */
export function QuoteNoteBox({ quote, note, draft, loadError = false, onChangeDraft, onSave, onOpenNote }: QuoteNoteBoxProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const saved = note?.content ?? '';
  const text = draft ?? saved;
  const unchanged = text.trim() === saved.trim();

  const save = async () => {
    if (saving) return;
    triggerHaptic();
    setSaving(true);
    setError('');
    try {
      await onSave(text);
    } catch {
      setError('Could not save the note. Your text is still here, please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={styles.card}>
      <FormField
        label="Your note on this quote"
        value={text}
        onChangeText={(value) => {
          onChangeDraft(value);
          setError('');
        }}
        placeholder="What does it mean for you today?"
        multiline
        error={
          error ||
          (loadError
            ? 'Saved notes could not be read right now. Restart the app before saving so nothing is overwritten.'
            : undefined)
        }
        helper={note && unchanged ? 'Saved in Notes, together with the quote.' : undefined}
      />
      <View style={styles.actions}>
        {note ? <Button label="Open in Notes" variant="ghost" onPress={() => onOpenNote(note)} style={styles.action} /> : null}
        <Button
          label={note ? 'Update note' : 'Add to Notes'}
          accessibilityLabel={`${note ? 'Update' : 'Add'} note about: ${quote.quote}`}
          onPress={() => void save()}
          disabled={loadError || unchanged || text.trim() === ''}
          loading={saving}
          style={styles.action}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  action: { flexGrow: 1 },
});
