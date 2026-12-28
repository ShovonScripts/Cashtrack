import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { GlyphName } from '@/constants/icons';
import { FeatureColors } from '@/constants/theme';
import { NOTE_FOLDER_HUES, NOTE_FOLDER_ICONS, type NoteFolderHue } from '@/utils/note-folders';

/** A folder's colour. Anything unknown (old or hand-edited data) reads as grey. */
export function folderColor(hue: string): string {
  return (NOTE_FOLDER_HUES as readonly string[]).includes(hue) ? FeatureColors[hue as NoteFolderHue] : FeatureColors.gray;
}

/** A folder's glyph, falling back when a stored name is not in the icon set. */
export function folderGlyph(icon: string): GlyphName {
  return icon in MaterialCommunityIcons.glyphMap ? (icon as GlyphName) : NOTE_FOLDER_ICONS[0].icon;
}
