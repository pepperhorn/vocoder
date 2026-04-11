# Octave Pedal — Design

**Date:** 2026-04-11
**Status:** Approved (design phase)
**Scope:** One new effect block in the existing FX chain.

## Goal

Add an "Octave" pedal that can shift pitch up or down, double the original signal at an octave (or any interval), or harmonize at musical intervals.

## Architecture

Single new entry in the existing effect-chain pipeline. Same pattern as Saturator, Chorus, etc: one Tone.js node with 1-input/1-output, slotted into `createToneEffect()` and `EFFECT_DEFS`. No changes to `AudioEngine`, `rebuildChain()`, or graph topology.

## DSP

`Tone.PitchShift` covers all three behaviors with two parameters:

| Param | Range | Default | Behavior |
|-------|-------|---------|----------|
| `pitch` | -12 to +12 semitones, step 1 | +12 | Sets `Tone.PitchShift.pitch` |
| `mix`   | 0.0 to 1.0, step 0.01 | 0.5 | Sets `Tone.PitchShift.wet` |

Mix mapping (the whole reason this is one node, not two):

- `mix = 1.0` → only the shifted signal. `pitch = +12` is octave up. `pitch = -12` is octave down.
- `mix = 0.5` → original blended with shifted. `pitch = +12` is octave doubling. `pitch = +7` is a perfect fifth on top. `pitch = -12` is sub-octave layered under.
- `mix = 0.0` → bypass.

`windowSize: 0.1` (Tone.js default) — sweet spot between latency and artifacts for vocoded vocal material.

## Files Touched

1. **`src/types.ts`** — add `'octave'` to the `EffectType` union.
2. **`src/audio/effects.ts`** — add `octave` entry to `EFFECT_DEFS`, add `case 'octave'` to `createToneEffect()`.
3. **`src/state/useVocoderStore.ts`** — add Octave to `DEFAULT_CHAIN`, disabled by default, between Formant and Saturator.

That's it. No new components. The existing pedal renderer reads `EFFECT_DEFS[type].params` and draws sliders for whatever's there.

## EFFECT_DEFS Entry

```ts
octave: {
  label: 'Octave',
  defaultVisual: 'pedal',
  color: '#00d4aa',
  params: {
    pitch: { label: 'Pitch', min: -12, max: 12, step: 1, default: 12 },
    mix:   { label: 'Mix',   min: 0,   max: 1,  step: 0.01, default: 0.5 },
  },
},
```

## Factory Case

```ts
case 'octave': {
  const shifter = new Tone.PitchShift({
    pitch: params.pitch ?? 12,
    windowSize: 0.1,
  });
  shifter.wet.value = params.mix ?? 0.5;
  return shifter;
}
```

## Default Chain Position

Inserted into `DEFAULT_CHAIN` between Formant and Saturator, with `enabled: false`. Discoverable on first load but doesn't change the default sound for anyone who already had the rig dialed in.

```ts
{ id: uuid(), type: 'octave', label: 'Octave', enabled: false, params: getDefaultParams('octave'), visual: 'pedal' },
```

## Out of Scope

- Mode dropdown / preset names. Two raw sliders to match every other pedal.
- Synth-side keyboard transpose (the hardware-synth-style ±octave switch). Different concern, different feature.
- Multi-voice harmonizer (would need parallel chain branches; current architecture is strictly serial).
- Interval-name labels on the slider. Raw semitones — +12 means octave, the user learns it.
- Pitch range beyond ±12 semitones. Tone.PitchShift artifacts get loud past one octave.

## Testing

No unit tests in the project. Verification is manual:

1. Run `npm run dev -- --host 0.0.0.0`, arm the engine, play notes.
2. Enable the Octave pedal. Expect doubling (default `pitch=+12, mix=0.5`).
3. Slide Mix to 1.0 — should hear only the octave-up signal, original gone.
4. Slide Pitch to -12 — should hear sub-octave doubling.
5. Slide Pitch to +7 with Mix at 0.5 — should hear perfect fifth harmony.
6. Disable the pedal — chain should pass through unchanged.
7. Drag the pedal to a different chain position — should still work after rebuild.
