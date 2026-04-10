/**
 * Ableton-style computer keyboard → MIDI note mapping.
 *
 * White keys: a s d f g h j k l  → C D E F G A B C D (starting at octave)
 * Black keys: w e   t y u   o p  → C# D#   F# G# A#   C# D#
 * z / x = octave down / up
 * c / v = velocity down / up
 */

// Base note numbers relative to C of the current octave
const WHITE_KEYS: Record<string, number> = {
  a: 0,  // C
  s: 2,  // D
  d: 4,  // E
  f: 5,  // F
  g: 7,  // G
  h: 9,  // A
  j: 11, // B
  k: 12, // C+1
  l: 14, // D+1
};

const BLACK_KEYS: Record<string, number> = {
  w: 1,  // C#
  e: 3,  // D#
  t: 6,  // F#
  y: 8,  // G#
  u: 10, // A#
  o: 13, // C#+1
  p: 15, // D#+1
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const note = NOTE_NAMES[midi % 12];
  return `${note}${octave}`;
}

export interface KeyboardMidiConfig {
  octave: number;    // current octave (default 3 → C3 = MIDI 48)
  velocity: number;  // 0-127 (default 100)
}

export function getDefaultConfig(): KeyboardMidiConfig {
  return { octave: 3, velocity: 100 };
}

/** Returns MIDI note number for a key press, or null if not a note key */
export function keyToMidi(key: string, config: KeyboardMidiConfig): number | null {
  const lower = key.toLowerCase();
  const offset = WHITE_KEYS[lower] ?? BLACK_KEYS[lower] ?? null;
  if (offset === null) return null;
  // C3 = MIDI 48 when octave = 3
  const midi = (config.octave + 1) * 12 + offset;
  return midi >= 0 && midi <= 127 ? midi : null;
}

/** Check if a key is a note key (for preventing default) */
export function isNoteKey(key: string): boolean {
  const lower = key.toLowerCase();
  return lower in WHITE_KEYS || lower in BLACK_KEYS;
}

/** Check if key is an octave/velocity modifier */
export function isModifierKey(key: string): boolean {
  return ['z', 'x', 'c', 'v'].includes(key.toLowerCase());
}

/** Apply modifier and return updated config */
export function applyModifier(key: string, config: KeyboardMidiConfig): KeyboardMidiConfig {
  const lower = key.toLowerCase();
  switch (lower) {
    case 'z': return { ...config, octave: Math.max(0, config.octave - 1) };
    case 'x': return { ...config, octave: Math.min(8, config.octave + 1) };
    case 'c': return { ...config, velocity: Math.max(10, config.velocity - 15) };
    case 'v': return { ...config, velocity: Math.min(127, config.velocity + 15) };
    default: return config;
  }
}

/** All note keys for the keyboard hint strip */
export const ALL_KEYS = [
  // Row 1 (black keys)
  { key: 'w', label: 'W', isBlack: true },
  { key: 'e', label: 'E', isBlack: true },
  { key: '', label: '', isBlack: true },   // gap above F
  { key: 't', label: 'T', isBlack: true },
  { key: 'y', label: 'Y', isBlack: true },
  { key: 'u', label: 'U', isBlack: true },
  { key: '', label: '', isBlack: true },   // gap above C+1
  { key: 'o', label: 'O', isBlack: true },
  { key: 'p', label: 'P', isBlack: true },
  // Row 2 (white keys)
  { key: 'a', label: 'A', isBlack: false },
  { key: 's', label: 'S', isBlack: false },
  { key: 'd', label: 'D', isBlack: false },
  { key: 'f', label: 'F', isBlack: false },
  { key: 'g', label: 'G', isBlack: false },
  { key: 'h', label: 'H', isBlack: false },
  { key: 'j', label: 'J', isBlack: false },
  { key: 'k', label: 'K', isBlack: false },
  { key: 'l', label: 'L', isBlack: false },
];
