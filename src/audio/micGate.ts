/**
 * RMS-based noise gate with hysteresis.
 * Opens when mic level > openThreshold, closes when < closeThreshold
 * for longer than holdTime. Smooth attack/release on the gain node.
 */

export interface GateOptions {
  openThreshold?: number;   // dBFS, default -45
  closeThreshold?: number;  // dBFS, default -55
  attack?: number;          // seconds, default 0.005
  release?: number;         // seconds, default 0.08
  holdTime?: number;        // ms before close, default 50
}

export class MicGate {
  private ctx: AudioContext;
  private analyser: AnalyserNode;
  private gateGain: GainNode;
  private isOpen = false;
  private holdTimer: number | null = null;
  private rafId: number | null = null;
  private dataArray: Float32Array<ArrayBuffer>;

  private openThreshold: number;
  private closeThreshold: number;
  private attack: number;
  private release: number;
  private holdTime: number;

  /** Connect your source → gate.input, gate.output → destination */
  get input(): AnalyserNode { return this.analyser; }
  get output(): GainNode { return this.gateGain; }

  /** Current open state (for UI) */
  get open(): boolean { return this.isOpen; }

  constructor(ctx: AudioContext, opts: GateOptions = {}) {
    this.ctx = ctx;
    this.openThreshold = opts.openThreshold ?? -45;
    this.closeThreshold = opts.closeThreshold ?? -55;
    this.attack = opts.attack ?? 0.005;
    this.release = opts.release ?? 0.08;
    this.holdTime = opts.holdTime ?? 50;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    const buf = new ArrayBuffer(this.analyser.fftSize * 4);
    this.dataArray = new Float32Array(buf);

    this.gateGain = ctx.createGain();
    this.gateGain.gain.value = 0; // start closed

    this.analyser.connect(this.gateGain);
  }

  start() {
    const tick = () => {
      this.analyser.getFloatTimeDomainData(this.dataArray);
      const rms = this.computeRMS();
      const dbFS = 20 * Math.log10(Math.max(rms, 1e-10));

      if (dbFS > this.openThreshold && !this.isOpen) {
        this.openGate();
      } else if (dbFS < this.closeThreshold && this.isOpen) {
        this.startHold();
      } else if (dbFS >= this.closeThreshold && this.isOpen) {
        this.cancelHold();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
  }

  private computeRMS(): number {
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i] * this.dataArray[i];
    }
    return Math.sqrt(sum / this.dataArray.length);
  }

  private openGate() {
    this.cancelHold();
    this.isOpen = true;
    const now = this.ctx.currentTime;
    this.gateGain.gain.cancelScheduledValues(now);
    this.gateGain.gain.setTargetAtTime(1, now, this.attack);
  }

  private closeGate() {
    this.isOpen = false;
    const now = this.ctx.currentTime;
    this.gateGain.gain.cancelScheduledValues(now);
    this.gateGain.gain.setTargetAtTime(0, now, this.release);
  }

  private startHold() {
    if (this.holdTimer !== null) return;
    this.holdTimer = window.setTimeout(() => {
      this.closeGate();
      this.holdTimer = null;
    }, this.holdTime);
  }

  private cancelHold() {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
  }

  dispose() {
    this.stop();
    this.analyser.disconnect();
    this.gateGain.disconnect();
  }
}
