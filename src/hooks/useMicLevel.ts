import { useEffect, useRef, type RefObject } from 'react';

/**
 * Fully imperative mic level observer. Owns a dedicated AudioContext and
 * GainNode so we can apply user-controlled input gain before measurement.
 * Calls `onLevel(dbFS, normalized)` every animation frame.
 *
 *   dbFS       — raw measurement in dBFS (-Infinity..0)
 *   normalized — 0..1 mapped from -60..0 dBFS after gain, clamped
 */
export function useMicLevelImperative(
  stream: MediaStream | null,
  gainRef: RefObject<number>,
  onLevel: (dbFS: number, normalized: number) => void
) {
  const onLevelRef = useRef(onLevel);
  onLevelRef.current = onLevel;

  useEffect(() => {
    if (!stream) {
      onLevelRef.current(-Infinity, 0);
      return;
    }

    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const gainNode = ctx.createGain();
    gainNode.gain.value = gainRef.current ?? 1.0;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0;
    source.connect(gainNode);
    gainNode.connect(analyser);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => { /* ok */ });
    }

    const buf = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    let smoothedDb = -60;
    let raf = 0;

    const tick = () => {
      // Update gain live
      gainNode.gain.value = gainRef.current ?? 1.0;

      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const dbFS = 20 * Math.log10(Math.max(rms, 1e-10));

      // Smooth in dB space: fast attack, slow release
      const coef = dbFS > smoothedDb ? 0.45 : 0.08;
      smoothedDb = smoothedDb + (dbFS - smoothedDb) * coef;

      // Map -60..0 dB → 0..1
      const normalized = Math.max(0, Math.min(1, (smoothedDb + 60) / 60));

      onLevelRef.current(smoothedDb, normalized);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      try { source.disconnect(); } catch { /* ok */ }
      try { gainNode.disconnect(); } catch { /* ok */ }
      try { analyser.disconnect(); } catch { /* ok */ }
      try { ctx.close(); } catch { /* ok */ }
    };
  }, [stream, gainRef]);
}

/**
 * DOM-imperative helper for the compact MIC indicator in the device bar
 * (LED dot + glowing label + small horizontal VU meter). Mutates refs
 * each frame — zero React re-renders.
 */
export function useMicLevelDOM(
  stream: MediaStream | null,
  gainRef: RefObject<number>,
  ledRef: RefObject<HTMLElement | null>,
  labelRef: RefObject<HTMLElement | null>,
  barRef: RefObject<HTMLElement | null>
) {
  useMicLevelImperative(stream, gainRef, (_dbFS, level) => {
    const led = ledRef.current;
    const label = labelRef.current;
    const bar = barRef.current;

    if (led) {
      led.style.background = `rgba(57, 255, 136, ${0.15 + level * 0.85})`;
      led.style.boxShadow = `0 0 ${2 + level * 14}px rgba(57, 255, 136, ${0.2 + level * 0.8}), 0 0 ${4 + level * 24}px rgba(57, 255, 136, ${0.1 + level * 0.55})`;
    }
    if (label) {
      label.style.color = `rgba(57, 255, 136, ${0.35 + level * 0.65})`;
      label.style.textShadow = `0 0 ${2 + level * 10}px rgba(57, 255, 136, ${0.25 + level * 0.7})`;
    }
    if (bar) {
      bar.style.width = `${Math.round(level * 100)}%`;
    }
  });
}
