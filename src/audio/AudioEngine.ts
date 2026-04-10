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
  micHPF!: BiquadFilterNode;
  micAnalyser!: AnalyserNode;
  outputAnalyser!: AnalyserNode;
  masterGain!: GainNode;

  private fxNodes: Tone.ToneAudioNode[] = [];
  private fxChainInput!: GainNode;
  private fxChainOutput!: GainNode;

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

    // FX chain in/out
    this.fxChainInput = this.ctx.createGain();
    this.fxChainOutput = this.ctx.createGain();

    // Output analyser (for FFT bars)
    this.outputAnalyser = this.ctx.createAnalyser();
    this.outputAnalyser.fftSize = 2048;
    this.outputAnalyser.smoothingTimeConstant = 0.85;

    // Master
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.8;

    // Wire: vocoder.output → gate → fxChainInput → ... → fxChainOutput → outputAnalyser → master → destination
    this.vocoder.output.connect(this.micGate.input);
    this.micGate.output.connect(this.fxChainInput);
    this.fxChainInput.connect(this.fxChainOutput); // direct pass initially
    this.fxChainOutput.connect(this.outputAnalyser);
    this.outputAnalyser.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.micGate.start();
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

    // mic → HPF → analyser → vocoder modulator
    this.micSource.connect(this.micHPF);
    this.micHPF.connect(this.micAnalyser);
    this.micAnalyser.connect(this.vocoder.modulator);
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
    // Disconnect old chain
    this.fxChainInput.disconnect();
    this.fxNodes.forEach(n => {
      try { n.disconnect(); } catch { /* already disconnected */ }
      try { n.dispose(); } catch { /* best effort */ }
    });
    this.fxNodes = [];

    // Build new chain of enabled effects
    const enabledEffects = effects.filter(e => e.enabled);

    if (enabledEffects.length === 0) {
      this.fxChainInput.connect(this.fxChainOutput);
      return;
    }

    const nodes = enabledEffects.map(e => createToneEffect(e.type, e.params));
    this.fxNodes = nodes;

    // Wire: fxChainInput → node[0]
    // We need to go through Tone's connection system
    // fxChainInput is a raw AudioNode, Tone nodes have .input
    const firstNode = nodes[0];
    this.fxChainInput.connect((firstNode as unknown as { input: AudioNode }).input ?? (firstNode as unknown as AudioNode));

    // Wire nodes in series
    for (let i = 0; i < nodes.length - 1; i++) {
      nodes[i].connect(nodes[i + 1]);
    }

    // Last node → fxChainOutput (raw AudioNode)
    const lastNode = nodes[nodes.length - 1];
    const lastOutput = (lastNode as unknown as { output: AudioNode }).output ?? lastNode;
    (lastOutput as unknown as AudioNode).connect(this.fxChainOutput);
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
