import { useEffect, useState } from 'react';
import { WebMidi, type Input, type NoteMessageEvent } from 'webmidi';
import { useVocoderStore } from '../state/useVocoderStore';

interface MidiCallbacks {
  noteOn: (midi: number, velocity: number) => void;
  noteOff: (midi: number) => void;
}

export function useWebMidi({ noteOn, noteOff }: MidiCallbacks) {
  const [inputs, setInputs] = useState<Input[]>([]);
  const [enabled, setEnabled] = useState(false);
  const midiDeviceId = useVocoderStore((s) => s.midiDeviceId);
  const setMidiDevice = useVocoderStore((s) => s.setMidiDevice);
  const addNote = useVocoderStore((s) => s.addNote);
  const removeNote = useVocoderStore((s) => s.removeNote);

  // Enable WebMidi
  useEffect(() => {
    WebMidi.enable({ sysex: false })
      .then(() => {
        setEnabled(true);
        setInputs([...WebMidi.inputs]);

        WebMidi.addListener('connected', () => setInputs([...WebMidi.inputs]));
        WebMidi.addListener('disconnected', () => setInputs([...WebMidi.inputs]));

        // Auto-select first input if none selected
        if (!midiDeviceId && WebMidi.inputs.length > 0) {
          setMidiDevice(WebMidi.inputs[0].id);
        }
      })
      .catch(() => {
        // WebMidi not available — that's fine, keyboard still works
        setEnabled(false);
      });

    return () => {
      try { WebMidi.disable(); } catch { /* ok */ }
    };
  }, []);

  // Bind to selected device
  useEffect(() => {
    if (!enabled || !midiDeviceId) return;

    const input = WebMidi.inputs.find((i) => i.id === midiDeviceId);
    if (!input) return;

    const onNoteOn = (e: NoteMessageEvent) => {
      const midi = e.note.number;
      const vel = Math.round(e.note.attack * 127);
      noteOn(midi, vel);
      addNote(midi);
    };

    const onNoteOff = (e: NoteMessageEvent) => {
      const midi = e.note.number;
      noteOff(midi);
      removeNote(midi);
    };

    input.addListener('noteon', onNoteOn);
    input.addListener('noteoff', onNoteOff);

    return () => {
      try {
        input.removeListener('noteon', onNoteOn);
        input.removeListener('noteoff', onNoteOff);
      } catch { /* ok */ }
    };
  }, [enabled, midiDeviceId, noteOn, noteOff, addNote, removeNote]);

  return { inputs, enabled, midiDeviceId, setMidiDevice };
}
