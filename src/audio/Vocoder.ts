/**
 * Channel Vocoder — 16-band BiquadFilter bank implementation.
 *
 * Carrier (synth) and Modulator (mic) are each split into N parallel
 * band-pass filters. Each modulator band's envelope controls the gain
 * on the matching carrier band. The sum is the vocoded output.
 *
 * Includes a sibilance path (HPF on modulator mixed in lightly) so
 * consonants like "s" and "t" punch through.
 */

const DEFAULT_BANDS = 16;
const MIN_FREQ = 80;
const MAX_FREQ = 8000;
const ENVELOPE_FREQ = 20; // lowpass cutoff for envelope follower

export class ChannelVocoder {
  private ctx: AudioContext;
  private _input: GainNode;       // carrier in
  private _modulator: GainNode;   // mic in
  private _output: GainNode;      // summed out
  private bandCount: number;
  private carrierBands: BiquadFilterNode[] = [];
  private modulatorBands: BiquadFilterNode[] = [];
  private envelopes: GainNode[] = [];
  private followers: BiquadFilterNode[] = [];
  private shapers: WaveShaperNode[] = [];
  private sibilanceFilter: BiquadFilterNode;
  private sibilanceGain: GainNode;

  get input(): GainNode { return this._input; }
  get modulator(): GainNode { return this._modulator; }
  get output(): GainNode { return this._output; }

  constructor(ctx: AudioContext, bands = DEFAULT_BANDS) {
    this.ctx = ctx;
    this.bandCount = bands;

    this._input = ctx.createGain();
    this._modulator = ctx.createGain();
    this._output = ctx.createGain();
    this._output.gain.value = 1.0;

    // Sibilance path — HPF at 6kHz mixed at low level
    this.sibilanceFilter = ctx.createBiquadFilter();
    this.sibilanceFilter.type = 'highpass';
    this.sibilanceFilter.frequency.value = 6000;
    this.sibilanceFilter.Q.value = 0.7;

    this.sibilanceGain = ctx.createGain();
    this.sibilanceGain.gain.value = 0.25;

    this._modulator.connect(this.sibilanceFilter);
    this.sibilanceFilter.connect(this.sibilanceGain);
    this.sibilanceGain.connect(this._output);

    this.buildBands(bands);
  }

  private buildBands(n: number) {
    // Disconnect old bands if rebuilding
    this.carrierBands.forEach(b => b.disconnect());
    this.modulatorBands.forEach(b => b.disconnect());
    this.envelopes.forEach(b => b.disconnect());
    this.followers.forEach(b => b.disconnect());
    this.shapers.forEach(b => b.disconnect());

    this.carrierBands = [];
    this.modulatorBands = [];
    this.envelopes = [];
    this.followers = [];
    this.shapers = [];

    const ctx = this.ctx;

    // Log-spaced center frequencies
    const logMin = Math.log2(MIN_FREQ);
    const logMax = Math.log2(MAX_FREQ);

    for (let i = 0; i < n; i++) {
      const logFreq = logMin + (i / (n - 1)) * (logMax - logMin);
      const freq = Math.pow(2, logFreq);
      const Q = 4; // narrower = more defined vocoder character

      // Carrier band filter
      const cBand = ctx.createBiquadFilter();
      cBand.type = 'bandpass';
      cBand.frequency.value = freq;
      cBand.Q.value = Q;

      // Modulator band filter
      const mBand = ctx.createBiquadFilter();
      mBand.type = 'bandpass';
      mBand.frequency.value = freq;
      mBand.Q.value = Q;

      // Rectifier (abs via waveshaper)
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let j = 0; j < 256; j++) {
        curve[j] = Math.abs((j / 128) - 1);
      }
      shaper.curve = curve;

      // Envelope follower — lowpass at ~20Hz
      const follower = ctx.createBiquadFilter();
      follower.type = 'lowpass';
      follower.frequency.value = ENVELOPE_FREQ;
      follower.Q.value = 0.5;

      // Gain node controlled by envelope
      const envelope = ctx.createGain();
      envelope.gain.value = 0;

      // Wire modulator: modBand → shaper → follower → envelope.gain (AudioParam)
      this._modulator.connect(mBand);
      mBand.connect(shaper);
      shaper.connect(follower);
      follower.connect(envelope.gain);

      // Wire carrier: carrierBand → envelope → output
      this._input.connect(cBand);
      cBand.connect(envelope);
      envelope.connect(this._output);

      this.carrierBands.push(cBand);
      this.modulatorBands.push(mBand);
      this.shapers.push(shaper);
      this.followers.push(follower);
      this.envelopes.push(envelope);
    }

    this.bandCount = n;
  }

  setBands(n: number) {
    this.buildBands(n);
  }

  getBandCount() {
    return this.bandCount;
  }

  dispose() {
    this.carrierBands.forEach(b => b.disconnect());
    this.modulatorBands.forEach(b => b.disconnect());
    this.envelopes.forEach(b => b.disconnect());
    this.followers.forEach(b => b.disconnect());
    this.shapers.forEach(b => b.disconnect());
    this.sibilanceFilter.disconnect();
    this.sibilanceGain.disconnect();
    this._input.disconnect();
    this._modulator.disconnect();
    this._output.disconnect();
  }
}
