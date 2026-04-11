/**
 * Effect factories — create Tone.js effect nodes from EffectNode descriptors.
 * Each factory returns the Tone effect instance + default param ranges.
 */
import * as Tone from 'tone';
import type { EffectType } from '../types';

export interface EffectParam {
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
  control?: 'knob' | 'step-slider';
}

export interface EffectDef {
  label: string;
  defaultVisual: 'pedal' | 'bulb';
  color: string; // enclosure color
  params: Record<string, EffectParam>;
}

export const EFFECT_DEFS: Record<EffectType, EffectDef> = {
  formant: {
    label: 'Formant',
    defaultVisual: 'bulb',
    color: '#8a2be2',
    params: {
      shift: { label: 'Shift', min: -12, max: 12, step: 1, default: 0 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.8 },
    },
  },
  octave: {
    label: 'Octave',
    defaultVisual: 'pedal',
    color: '#00d4aa',
    params: {
      pitch: { label: 'Pitch', min: -12, max: 12, step: 1, default: 12, control: 'step-slider' },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
  saturation: {
    label: 'Saturator',
    defaultVisual: 'pedal',
    color: '#ffa94d',
    params: {
      drive: { label: 'Drive', min: 1, max: 50, step: 1, default: 8 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.6 },
    },
  },
  distortion: {
    label: 'Distortion',
    defaultVisual: 'pedal',
    color: '#ff2e88',
    params: {
      amount: { label: 'Amount', min: 0, max: 1, step: 0.01, default: 0.3 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
  bitcrush: {
    label: 'BitCrush',
    defaultVisual: 'bulb',
    color: '#15f7ff',
    params: {
      bits: { label: 'Bits', min: 1, max: 16, step: 1, default: 8 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
  chorus: {
    label: 'Chorus',
    defaultVisual: 'pedal',
    color: '#5b8def',
    params: {
      frequency: { label: 'Rate', min: 0.1, max: 10, step: 0.1, default: 1.5 },
      depth: { label: 'Depth', min: 0, max: 1, step: 0.01, default: 0.7 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
  delay: {
    label: 'Delay',
    defaultVisual: 'pedal',
    color: '#2ecc71',
    params: {
      time: { label: 'Time', min: 0.05, max: 1.0, step: 0.01, default: 0.3 },
      feedback: { label: 'Feedback', min: 0, max: 0.9, step: 0.01, default: 0.4 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.35 },
    },
  },
  reverb: {
    label: 'Reverb',
    defaultVisual: 'bulb',
    color: '#9b59b6',
    params: {
      decay: { label: 'Decay', min: 0.5, max: 10, step: 0.1, default: 3.0 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.3 },
    },
  },
  compressor: {
    label: 'Compressor',
    defaultVisual: 'pedal',
    color: '#e74c3c',
    params: {
      threshold: { label: 'Thresh', min: -60, max: 0, step: 1, default: -24 },
      ratio: { label: 'Ratio', min: 1, max: 20, step: 0.5, default: 4 },
      attack: { label: 'Attack', min: 0.001, max: 0.5, step: 0.001, default: 0.003 },
      release: { label: 'Release', min: 0.01, max: 1, step: 0.01, default: 0.25 },
    },
  },
  filter: {
    label: 'Filter',
    defaultVisual: 'pedal',
    color: '#f39c12',
    params: {
      frequency: { label: 'Freq', min: 20, max: 20000, step: 1, default: 2000 },
      Q: { label: 'Q', min: 0.1, max: 20, step: 0.1, default: 1 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 1 },
    },
  },
  phaser: {
    label: 'Phaser',
    defaultVisual: 'bulb',
    color: '#1abc9c',
    params: {
      frequency: { label: 'Rate', min: 0.1, max: 15, step: 0.1, default: 0.5 },
      depth: { label: 'Depth', min: 0, max: 1, step: 0.01, default: 0.5 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
};

/**
 * Create a Tone.js effect from an EffectType and params.
 * Returns an AudioNode-compatible Tone effect.
 */
export function createToneEffect(type: EffectType, params: Record<string, number>): Tone.ToneAudioNode {
  switch (type) {
    case 'formant': {
      // Formant shift approximation: a pair of resonant bandpass filters
      // tuned to vowel formant frequencies, shifted by the shift param.
      // Clamp shift so frequency stays positive (Tone.Filter throws on <=0).
      const shift = Math.max(-8, Math.min(8, params.shift ?? 0));
      const baseFreq = Math.max(200, 1000 + shift * 80);
      const filter = new Tone.Filter({
        frequency: baseFreq,
        type: 'bandpass',
        Q: 4,
      });
      return filter;
    }
    case 'octave': {
      const shifter = new Tone.PitchShift({
        pitch: params.pitch ?? 12,
        windowSize: 0.1,
      });
      shifter.wet.value = params.mix ?? 0.5;
      return shifter;
    }
    case 'saturation': {
      // Chebyshev waveshaper for warm saturation
      const cheb = new Tone.Chebyshev(params.drive ?? 8);
      cheb.wet.value = params.mix ?? 0.6;
      return cheb;
    }
    case 'distortion': {
      const dist = new Tone.Distortion(params.amount ?? 0.3);
      dist.wet.value = params.mix ?? 0.5;
      return dist;
    }
    case 'bitcrush': {
      const crush = new Tone.BitCrusher(params.bits ?? 8);
      crush.wet.value = params.mix ?? 0.5;
      return crush;
    }
    case 'chorus': {
      const chorus = new Tone.Chorus({
        frequency: params.frequency ?? 1.5,
        depth: params.depth ?? 0.7,
        delayTime: 3.5,
      }).start();
      chorus.wet.value = params.mix ?? 0.5;
      return chorus;
    }
    case 'delay': {
      const delay = new Tone.FeedbackDelay({
        delayTime: params.time ?? 0.3,
        feedback: params.feedback ?? 0.4,
      });
      delay.wet.value = params.mix ?? 0.35;
      return delay;
    }
    case 'reverb': {
      const reverb = new Tone.Reverb({
        decay: params.decay ?? 3.0,
      });
      reverb.wet.value = params.mix ?? 0.3;
      return reverb;
    }
    case 'compressor': {
      const comp = new Tone.Compressor({
        threshold: params.threshold ?? -24,
        ratio: params.ratio ?? 4,
        attack: params.attack ?? 0.003,
        release: params.release ?? 0.25,
      });
      return comp;
    }
    case 'filter': {
      const filt = new Tone.Filter({
        frequency: params.frequency ?? 2000,
        Q: params.Q ?? 1,
        type: 'lowpass',
      });
      return filt;
    }
    case 'phaser': {
      const phaser = new Tone.Phaser({
        frequency: params.frequency ?? 0.5,
        baseFrequency: 350,
        octaves: 3,
      });
      phaser.wet.value = params.mix ?? 0.5;
      return phaser;
    }
  }
}

/** Get default params for an effect type */
export function getDefaultParams(type: EffectType): Record<string, number> {
  const def = EFFECT_DEFS[type];
  const params: Record<string, number> = {};
  for (const [key, p] of Object.entries(def.params)) {
    params[key] = p.default;
  }
  return params;
}
