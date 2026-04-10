import { useVocoderStore } from '../state/useVocoderStore';
import { keyToMidi, midiToNoteName } from '../audio/midiKeyboard';

const BLACK_KEYS_ROW = [
  { key: 'w', label: 'W' },
  { key: 'e', label: 'E' },
  { key: '', label: '' },
  { key: 't', label: 'T' },
  { key: 'y', label: 'Y' },
  { key: 'u', label: 'U' },
  { key: '', label: '' },
  { key: 'o', label: 'O' },
  { key: 'p', label: 'P' },
];

const WHITE_KEYS_ROW = [
  { key: 'a', label: 'A' },
  { key: 's', label: 'S' },
  { key: 'd', label: 'D' },
  { key: 'f', label: 'F' },
  { key: 'g', label: 'G' },
  { key: 'h', label: 'H' },
  { key: 'j', label: 'J' },
  { key: 'k', label: 'K' },
  { key: 'l', label: 'L' },
];

export function KeyboardHint() {
  const activeNotes = useVocoderStore((s) => s.activeNotes);
  const octave = useVocoderStore((s) => s.octave);
  const velocity = useVocoderStore((s) => s.velocity);

  const isActive = (key: string) => {
    if (!key) return false;
    const midi = keyToMidi(key, { octave, velocity });
    return midi !== null && activeNotes.has(midi);
  };

  const getNote = (key: string) => {
    if (!key) return '';
    const midi = keyToMidi(key, { octave, velocity });
    return midi !== null ? midiToNoteName(midi) : '';
  };

  return (
    <div className="keyboard-hint panel p-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] uppercase tracking-widest opacity-30" style={{ fontFamily: 'var(--font-display)' }}>
          Computer Keyboard
        </span>
      </div>

      {/* Black keys row */}
      <div className="flex gap-1 justify-center mb-1 pl-3">
        {BLACK_KEYS_ROW.map((k, i) =>
          k.key ? (
            <div key={i} className={`kbd-key black-key ${isActive(k.key) ? 'active' : ''}`}>
              <div className="flex flex-col items-center leading-none">
                <span>{k.label}</span>
              </div>
            </div>
          ) : (
            <div key={i} className="w-[28px]" /> // gap
          )
        )}
      </div>

      {/* White keys row */}
      <div className="flex gap-1 justify-center">
        {WHITE_KEYS_ROW.map((k, i) => (
          <div key={i} className="flex flex-col items-center gap-0.5">
            <div className={`kbd-key ${isActive(k.key) ? 'active' : ''}`}>
              {k.label}
            </div>
            <span className="text-[7px] opacity-25">{getNote(k.key)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
