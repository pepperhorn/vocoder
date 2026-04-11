export type EffectType =
  | 'formant'
  | 'octave'
  | 'saturation'
  | 'distortion'
  | 'bitcrush'
  | 'chorus'
  | 'delay'
  | 'reverb'
  | 'compressor'
  | 'filter'
  | 'phaser';

export interface EffectNode {
  id: string;
  type: EffectType;
  label: string;
  enabled: boolean;
  params: Record<string, number>;
  visual: 'pedal' | 'bulb';
}

export interface MidiNote {
  note: string;   // e.g. "C3"
  midi: number;   // 0-127
  velocity: number;
}

export type NoteEvent =
  | { type: 'noteOn'; note: MidiNote }
  | { type: 'noteOff'; note: MidiNote };
