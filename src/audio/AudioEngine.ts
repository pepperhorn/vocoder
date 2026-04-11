/**
 * AudioEngine — owns the audio graph, vocoder, synth, mic, gate, and effect chain.
 *
 * Graph:
 *   mic → HPF → micAnalyser → vocoder.modulator
 *   PolySynth (carrier) → vocoder.input
 *   vocoder.output → gate → fxChain[0] → ... → fxChain[n] → outputAnalyser → master
 */
import * as Tone from 'tone';
import { ChannelVocoder } from './Vocoder';
import { MicGate } from './micGate';
import { createToneEffect } from './effects';
import type { EffectNode } from '../types';

export class AudioEngine {
  ctx!: AudioContext;
  synth!: Tone.PolySynth;
  vocoder!: ChannelVocoder;
  micGate!: MicGate;
  micStream: MediaStream | null = null;
  micSource: MediaStreamAudioSourceNode | null = null;
  micInputGain!: GainNode;
  micHPF!: BiquadFilterNode;
  micAnalyser!: AnalyserNode;
  outputAnalyser!: AnalyserNode;
  masterGain!: GainNode;

  private fxNodes: Tone.ToneAudioNode[] = [];
  private fxChainInput!: Tone.Gain;
  private fxChainOutput!: Tone.Gain;

  private _ready = false;
  get ready() { return this._ready; }

  async init() {
    await Tone.start();
    this.ctx = Tone.getContext().rawContext as AudioContext;

    // Carrier synth — rich sawtooth, 6 voices polyphony
    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.01, decay: 0.1, sustain: 0.8, release: 0.3 },
    });
    this.synth.maxPolyphony = 6;

    // Vocoder
    this.vocoder = new ChannelVocoder(this.ctx);

    // Connect synth → vocoder carrier input (via raw AudioNode)
    const synthOut = Tone.getContext().createGain();
    this.synth.connect(synthOut);
    synthOut.connect(this.vocoder.input);

    // Mic input gain — user controllable
    this.micInputGain = this.ctx.createGain();
    this.micInputGain.gain.value = 1.0;

    // Mic HPF — remove rumble below 80Hz
    this.micHPF = this.ctx.createBiquadFilter();
    this.micHPF.type = 'highpass';
    this.micHPF.frequency.value = 80;
    this.micHPF.Q.value = 0.7;

    // Mic analyser (for oscilloscope)
    this.micAnalyser = this.ctx.createAnalyser();
    this.micAnalyser.fftSize = 2048;
    this.micAnalyser.smoothingTimeConstant = 0.8;

    // Gate
    this.micGate = new MicGate(this.ctx);

    // FX chain in/out — Tone.Gain instances so they bridge cleanly with Tone effects
    this.fxChainInput = new Tone.Gain(1);
    this.fxChainOutput = new Tone.Gain(1);

    // Output analyser (for FFT bars) — raw sac AnalyserNode created via Tone's context
    // so it's in the same tracking namespace as Tone nodes.
    this.outputAnalyser = Tone.getContext().createAnalyser() as unknown as AnalyserNode;
    this.outputAnalyser.fftSize = 2048;
    this.outputAnalyser.smoothingTimeConstant = 0.85;

    // Master gain — also via Tone's context
    this.masterGain = Tone.getContext().createGain() as unknown as GainNode;
    this.masterGain.gain.value = 0.8;

    // Wire: vocoder.output → fxChainInput → ... → fxChainOutput → outputAnalyser → master → destination
    // Gate bypassed — vocoder envelope followers naturally silence the carrier
    // when there's no mic input (each band's gain is driven by its mic-band envelope).
    // Use Tone.connect() for cross-boundary (sac ↔ Tone) connections.
    Tone.connect(this.vocoder.output, this.fxChainInput);
    this.fxChainInput.connect(this.fxChainOutput); // Tone → Tone direct passthrough
    Tone.connect(this.fxChainOutput, this.outputAnalyser);
    this.outputAnalyser.connect(this.masterGain);
    Tone.connect(this.masterGain, Tone.getDestination());

    this._ready = true;
  }

  async setMic(deviceId?: string) {
    // Clean up old stream
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }

    const constraints: MediaStreamConstraints = {
      audio: deviceId
        ? { deviceId: { exact: deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        : { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    };

    this.micStream = await navigator.mediaDevices.getUserMedia(constraints);
    this.micSource = this.ctx.createMediaStreamSource(this.micStream);

    // mic → inputGain → HPF → analyser → vocoder modulator
    this.micSource.connect(this.micInputGain);
    this.micInputGain.connect(this.micHPF);
    this.micHPF.connect(this.micAnalyser);
    this.micAnalyser.connect(this.vocoder.modulator);
  }

  setMicGain(value: number) {
    if (this.micInputGain) {
      this.micInputGain.gain.value = Math.max(0, Math.min(2, value));
    }
  }

  noteOn(midi: number, velocity: number) {
    const freq = Tone.Frequency(midi, 'midi').toFrequency();
    const vel = velocity / 127;
    this.synth.triggerAttack(freq, Tone.now(), vel);
  }

  noteOff(midi: number) {
    const freq = Tone.Frequency(midi, 'midi').toFrequency();
    this.synth.triggerRelease(freq, Tone.now());
  }

  /**
   * Rebuild the effect chain from the ordered effect list.
   * Disconnects all existing, recreates, and re-wires.
   * Uses a short crossfade to avoid clicks.
   */
  rebuildChain(effects: EffectNode[]) {
    // Disconnect old chain — Tone-style disconnect (no args = disconnect all)
    try { this.fxChainInput.disconnect(); } catch { /* ok */ }
    this.fxNodes.forEach(n => {
      try { n.disconnect(); } catch { /* already disconnected */ }
      try { n.dispose(); } catch { /* best effort */ }
    });
    this.fxNodes = [];

    // Build new chain of enabled effects
    const enabledEffects = effects.filter(e => e.enabled);

    if (enabledEffects.length === 0) {
      // Direct passthrough: fxChainInput → fxChainOutput
      this.fxChainInput.connect(this.fxChainOutput);
      return;
    }

    const nodes = enabledEffects.map(e => createToneEffect(e.type, e.params));
    this.fxNodes = nodes;

    // Wire: fxChainInput → node[0] → node[1] → ... → node[n] → fxChainOutput
    // All Tone-to-Tone, uses Tone's connect which handles sac wrapping
    this.fxChainInput.connect(nodes[0]);
    for (let i = 0; i < nodes.length - 1; i++) {
      nodes[i].connect(nodes[i + 1]);
    }
    nodes[nodes.length - 1].connect(this.fxChainOutput);
  }

  /** Update a single effect parameter */
  updateEffectParam(_effectIndex: number, effects: EffectNode[]) {
    // Simple: just rebuild the whole chain
    this.rebuildChain(effects);
  }

  dispose() {
    this.micGate.dispose();
    this.vocoder.dispose();
    this.synth.dispose();
    this.fxNodes.forEach(n => { try { n.dispose(); } catch { /* ok */ } });
    if (this.micSource) this.micSource.disconnect();
    if (this.micStream) this.micStream.getTracks().forEach(t => t.stop());
  }
}

// Singleton
let _engine: AudioEngine | null = null;

export function getEngine(): AudioEngine {
  if (!_engine) _engine = new AudioEngine();
  return _engine;
}
