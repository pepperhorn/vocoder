import { useEffect, useRef } from 'react';
import {
  keyToMidi,
  isNoteKey,
  isModifierKey,
  applyModifier,
} from '../audio/midiKeyboard';
import { useVocoderStore } from '../state/useVocoderStore';

interface KeyboardCallbacks {
  noteOn: (midi: number, velocity: number) => void;
  noteOff: (midi: number) => void;
}

export function useComputerKeyboard({ noteOn, noteOff }: KeyboardCallbacks) {
  const octave = useVocoderStore((s) => s.octave);
  const velocity = useVocoderStore((s) => s.velocity);
  const setOctave = useVocoderStore((s) => s.setOctave);
  const setVelocity = useVocoderStore((s) => s.setVelocity);
  const addNote = useVocoderStore((s) => s.addNote);
  const removeNote = useVocoderStore((s) => s.removeNote);

  // Track held keys to prevent key-repeat triggering multiple noteOns
  const heldKeys = useRef<Set<string>>(new Set());
  // Map key → midi note for cleanup
  const keyMidiMap = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();

      if (isModifierKey(key)) {
        e.preventDefault();
        const config = applyModifier(key, { octave, velocity });
        setOctave(config.octave);
        setVelocity(config.velocity);
        return;
      }

      if (isNoteKey(key) && !heldKeys.current.has(key)) {
        e.preventDefault();
        heldKeys.current.add(key);
        const midi = keyToMidi(key, { octave, velocity });
        if (midi !== null) {
          keyMidiMap.current.set(key, midi);
          noteOn(midi, velocity);
          addNote(midi);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      if (isNoteKey(key) && heldKeys.current.has(key)) {
        e.preventDefault();
        heldKeys.current.delete(key);
        const midi = keyMidiMap.current.get(key);
        if (midi !== undefined) {
          noteOff(midi);
          removeNote(midi);
          keyMidiMap.current.delete(key);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      // Release all held notes on unmount
      heldKeys.current.forEach((key) => {
        const midi = keyMidiMap.current.get(key);
        if (midi !== undefined) {
          noteOff(midi);
          removeNote(midi);
        }
      });
      heldKeys.current.clear();
      keyMidiMap.current.clear();
    };
  }, [octave, velocity, noteOn, noteOff, addNote, removeNote, setOctave, setVelocity]);
}
