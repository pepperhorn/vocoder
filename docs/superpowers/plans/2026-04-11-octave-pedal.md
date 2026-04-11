# Octave Pedal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a new "Octave" effect pedal that uses Tone.PitchShift to shift pitch up/down, double at an octave, or harmonize at musical intervals via wet/dry blend.

**Architecture:** Single-node addition to the existing serial FX chain. No changes to AudioEngine, graph wiring, or React components — the existing pedal renderer reads `EFFECT_DEFS[type].params` and draws sliders generically. Three small file edits.

**Tech Stack:** TypeScript, React, Tone.js (`Tone.PitchShift`), Zustand store.

---

## Spec Reference

Full design: `docs/superpowers/specs/2026-04-11-octave-pedal-design.md`

## Note on Testing

This project has no unit test suite. Verification is done via:
1. TypeScript compile (`npx tsc --noEmit`) — catches type errors at every step.
2. Manual browser test at the end — the only way to verify audio actually works.

There is no TDD step in this plan because there is no test runner to write a failing test against. Each task instead has a `npx tsc --noEmit` verification step.

## File Structure

**Modified:**
- `src/types.ts` — add `'octave'` to the `EffectType` union (1 line)
- `src/audio/effects.ts` — add `octave` to `EFFECT_DEFS` and a case in `createToneEffect()` (~15 lines)
- `src/state/useVocoderStore.ts` — add Octave to `DEFAULT_CHAIN`, disabled, between Formant and Saturator (1 line)

**No new files. No deleted files. No component changes.**

---

## Task 1: Add 'octave' to the EffectType union

**Files:**
- Modify: `src/types.ts:1-11`

- [ ] **Step 1: Add `'octave'` to the type union**

Edit `src/types.ts`. The current union:

```ts
export type EffectType =
  | 'formant'
  | 'saturation'
  | 'distortion'
  | 'bitcrush'
  | 'chorus'
  | 'delay'
  | 'reverb'
  | 'compressor'
  | 'filter'
  | 'phaser';
```

Add `| 'octave'` between `'formant'` and `'saturation'` (alphabetically wrong but matches the planned default-chain order). Result:

```ts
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
```

- [ ] **Step 2: Run typecheck — expect failures in effects.ts**

Run: `npx tsc --noEmit`

Expected: Errors in `src/audio/effects.ts` because `EFFECT_DEFS` (a `Record<EffectType, EffectDef>`) is now missing the `octave` key, AND the `createToneEffect` switch is non-exhaustive. These errors will be fixed in Task 2. **Do not commit yet** — the project is in a broken state.

---

## Task 2: Add the Octave effect definition and factory

**Files:**
- Modify: `src/audio/effects.ts:23-120` (EFFECT_DEFS map)
- Modify: `src/audio/effects.ts:126-208` (createToneEffect switch)

- [ ] **Step 1: Add the `octave` entry to EFFECT_DEFS**

In `src/audio/effects.ts`, find the `EFFECT_DEFS` object. Insert this entry between `formant` and `saturation`:

```ts
  octave: {
    label: 'Octave',
    defaultVisual: 'pedal',
    color: '#00d4aa',
    params: {
      pitch: { label: 'Pitch', min: -12, max: 12, step: 1, default: 12 },
      mix: { label: 'Mix', min: 0, max: 1, step: 0.01, default: 0.5 },
    },
  },
```

The exact location: directly after the closing `},` of the `formant` block (around line 32) and before `saturation: {` (around line 33).

- [ ] **Step 2: Add the `case 'octave'` to createToneEffect**

In `src/audio/effects.ts`, find the `createToneEffect` function's switch statement. Insert this case directly after the `case 'formant': { ... }` block (around line 140) and before `case 'saturation':`:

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

- [ ] **Step 3: Run typecheck — expect zero errors**

Run: `npx tsc --noEmit`

Expected: Clean exit, no output. If you see errors:
- "Property 'octave' is missing in type" → the EFFECT_DEFS entry wasn't added or has a typo
- "Not all code paths return a value" / "Type ... is not assignable" → the switch case is missing or returns the wrong type
- "Module '\"tone\"' has no exported member 'PitchShift'" → unlikely, but if so check `node_modules/tone` is installed

- [ ] **Step 4: Commit Tasks 1 & 2 together**

```bash
git add src/types.ts src/audio/effects.ts
git commit -m "$(cat <<'EOF'
feat(effects): add Octave pedal using Tone.PitchShift

Single-node pitch shifter with Pitch (semitones, ±12) and Mix (wet/dry).
Mix at 1.0 = pure shift, Mix at 0.5 = doubled with original, enabling
octave doubling and interval harmonies in one node.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Add Octave to the default chain

**Files:**
- Modify: `src/state/useVocoderStore.ts:40-49` (DEFAULT_CHAIN array)

- [ ] **Step 1: Insert the Octave entry, disabled, between Formant and Saturator**

In `src/state/useVocoderStore.ts`, find `DEFAULT_CHAIN` (around line 40). Insert this line directly after the `formant` entry (line 41) and before the `saturation` entry (currently line 42):

```ts
  { id: uuid(), type: 'octave', label: 'Octave', enabled: false, params: getDefaultParams('octave'), visual: 'pedal' },
```

The resulting array:

```ts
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
```

Note: `enabled: false` is intentional — discoverable on first load but doesn't change the default sound for users who already had the rig dialed in. **Do not change it to `true`.**

Note: any user with a persisted store from a previous session will not see this new pedal — Zustand persist hydration uses the saved chain, not `DEFAULT_CHAIN`. That's expected and out of scope for this task. New users (no persisted state) will see the Octave pedal.

- [ ] **Step 2: Run typecheck**

Run: `npx tsc --noEmit`

Expected: Clean exit, no output.

- [ ] **Step 3: Commit**

```bash
git add src/state/useVocoderStore.ts
git commit -m "$(cat <<'EOF'
feat(store): add Octave pedal to default chain (disabled)

Slots between Formant and Saturator. Disabled by default so it's
discoverable but doesn't change the default sound for new sessions.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Manual browser verification

**Files:** None.

The TypeScript compiler can't tell you if the audio actually flows. This task is the only way to know it works.

- [ ] **Step 1: Start the dev server**

Run: `npm run dev -- --host 0.0.0.0`

Expected: Vite prints a local URL (typically `http://localhost:5173`) and a network URL.

- [ ] **Step 2: Open the app and arm the engine**

Open the local URL in a browser. Click the Arm button. Expect no console errors. The Octave pedal should appear in the chain between Formant and Saturator, visually disabled (greyed out / off).

- [ ] **Step 3: Test 1 — Octave doubling (default state)**

Enable the Octave pedal (it should still have its default params: `pitch=12, mix=0.5`). Play and hold a note (e.g. C3). Expected: you hear the original vocoded note plus an octave above it, blended at roughly equal volume.

If you only hear one pitch, the wet/dry blend isn't working — go re-check Task 2 Step 2's `shifter.wet.value = params.mix ?? 0.5` line.

- [ ] **Step 4: Test 2 — Pure octave shift up**

Drag the Mix slider to 1.0. Play the same note. Expected: only the octave-up signal, the original C3 is gone.

- [ ] **Step 5: Test 3 — Sub-octave doubling**

Drag the Pitch slider to -12, leave Mix at 1.0. Play the same note. Expected: only the octave-down signal. Then drag Mix back to 0.5 — expected: original C3 layered with the sub-octave.

- [ ] **Step 6: Test 4 — Perfect fifth harmony**

Drag Pitch to +7, Mix to 0.5. Play a note. Expected: the original note plus a perfect fifth above it (like a power chord).

- [ ] **Step 7: Test 5 — Bypass**

Disable the Octave pedal toggle. Play notes. Expected: chain passes through cleanly, no glitches, sound is identical to before the pedal was added.

- [ ] **Step 8: Test 6 — Drag reorder**

Drag the Octave pedal to a different chain position (e.g. after Distortion). Expected: pedal still works, chain rebuild doesn't crash. Watch the browser console for any errors during the rebuild.

- [ ] **Step 9: Stop the dev server**

Stop with Ctrl+C in the terminal running `npm run dev`.

- [ ] **Step 10: Push everything**

```bash
git push origin master
```

Expected: two new commits push to origin/master (the feat from Tasks 1-2, the feat from Task 3).

---

## Done When

- `npx tsc --noEmit` exits clean.
- All 6 manual tests in Task 4 pass.
- Both commits pushed to `origin/master`.
- The Octave pedal is visible in the chain UI between Formant and Saturator on a fresh session.

## Rollback

If audio breaks or the build fails after Task 2 and you can't quickly fix it:

```bash
git reset --hard HEAD~1   # undo the Tasks 1+2 commit
```

If only Task 3 broke something:

```bash
git reset --hard HEAD~1   # undo just the default-chain commit
```

The spec at `docs/superpowers/specs/2026-04-11-octave-pedal-design.md` was committed earlier and doesn't need to be touched.
