import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import type { EffectNode, EffectType } from '../types';
import { getDefaultParams, EFFECT_DEFS } from '../audio/effects';

interface VocoderState {
  // Audio state
  armed: boolean;
  micDeviceId: string | null;
  midiDeviceId: string | null;
  micGain: number; // 0..2 input gain multiplier

  // MIDI keyboard state
  octave: number;
  velocity: number;
  activeNotes: Set<number>; // held MIDI note numbers

  // Effects chain
  effects: EffectNode[];

  // Actions
  setArmed: (armed: boolean) => void;
  setMicDevice: (id: string | null) => void;
  setMidiDevice: (id: string | null) => void;
  setMicGain: (g: number) => void;
  setOctave: (oct: number) => void;
  setVelocity: (vel: number) => void;
  addNote: (midi: number) => void;
  removeNote: (midi: number) => void;

  // Effects actions
  addEffect: (type: EffectType) => void;
  removeEffect: (id: string) => void;
  toggleEffect: (id: string) => void;
  reorderEffects: (fromIndex: number, toIndex: number) => void;
  updateEffectParam: (id: string, key: string, value: number) => void;
  toggleVisual: (id: string) => void;
}

const DEFAULT_CHAIN: EffectNode[] = [
  { id: uuid(), type: 'formant', label: 'Formant', enabled: true, params: getDefaultParams('formant'), visual: 'bulb' },
  { id: uuid(), type: 'octave', label: 'Octave', enabled: false, params: getDefaultParams('octave'), visual: 'pedal' },
  { id: uuid(), type: 'saturation', label: 'Saturator', enabled: true, params: getDefaultParams('saturation'), visual: 'pedal' },
  { id: uuid(), type: 'distortion', label: 'Distortion', enabled: true, params: getDefaultParams('distortion'), visual: 'pedal' },
  { id: uuid(), type: 'bitcrush', label: 'BitCrush', enabled: true, params: getDefaultParams('bitcrush'), visual: 'bulb' },
  { id: uuid(), type: 'chorus', label: 'Chorus', enabled: true, params: getDefaultParams('chorus'), visual: 'pedal' },
  { id: uuid(), type: 'delay', label: 'Delay', enabled: true, params: getDefaultParams('delay'), visual: 'pedal' },
  { id: uuid(), type: 'reverb', label: 'Reverb', enabled: true, params: getDefaultParams('reverb'), visual: 'bulb' },
  { id: uuid(), type: 'compressor', label: 'Compressor', enabled: true, params: getDefaultParams('compressor'), visual: 'pedal' },
];

export const useVocoderStore = create<VocoderState>((set) => ({
  armed: false,
  micDeviceId: null,
  midiDeviceId: null,
  micGain: 0.1,
  octave: 3,
  velocity: 100,
  activeNotes: new Set<number>(),
  effects: DEFAULT_CHAIN,

  setArmed: (armed) => set({ armed }),
  setMicDevice: (id) => set({ micDeviceId: id }),
  setMidiDevice: (id) => set({ midiDeviceId: id }),
  setMicGain: (g) => set({ micGain: Math.max(0, Math.min(2, g)) }),
  setOctave: (oct) => set({ octave: Math.max(0, Math.min(8, oct)) }),
  setVelocity: (vel) => set({ velocity: Math.max(10, Math.min(127, vel)) }),

  addNote: (midi) =>
    set((s) => {
      const next = new Set(s.activeNotes);
      next.add(midi);
      return { activeNotes: next };
    }),
  removeNote: (midi) =>
    set((s) => {
      const next = new Set(s.activeNotes);
      next.delete(midi);
      return { activeNotes: next };
    }),

  addEffect: (type) =>
    set((s) => {
      const def = EFFECT_DEFS[type];
      const effect: EffectNode = {
        id: uuid(),
        type,
        label: def.label,
        enabled: true,
        params: getDefaultParams(type),
        visual: def.defaultVisual,
      };
      return { effects: [...s.effects, effect] };
    }),

  removeEffect: (id) =>
    set((s) => ({ effects: s.effects.filter((e) => e.id !== id) })),

  toggleEffect: (id) =>
    set((s) => ({
      effects: s.effects.map((e) =>
        e.id === id ? { ...e, enabled: !e.enabled } : e
      ),
    })),

  reorderEffects: (fromIndex, toIndex) =>
    set((s) => {
      const next = [...s.effects];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { effects: next };
    }),

  updateEffectParam: (id, key, value) =>
    set((s) => ({
      effects: s.effects.map((e) =>
        e.id === id ? { ...e, params: { ...e.params, [key]: value } } : e
      ),
    })),

  toggleVisual: (id) =>
    set((s) => ({
      effects: s.effects.map((e) =>
        e.id === id
          ? { ...e, visual: e.visual === 'pedal' ? 'bulb' : 'pedal' }
          : e
      ),
    })),
}));
