import { useEffect, useRef, useState, useCallback } from 'react';
import { getEngine, AudioEngine } from '../audio/AudioEngine';
import { useVocoderStore } from '../state/useVocoderStore';

export function useAudioEngine() {
  const engineRef = useRef<AudioEngine | null>(null);
  const [ready, setReady] = useState(false);
  const effects = useVocoderStore((s) => s.effects);
  const micGain = useVocoderStore((s) => s.micGain);

  const arm = useCallback(async () => {
    if (engineRef.current?.ready) return;
    const engine = getEngine();
    await engine.init();
    await engine.setMic();
    engineRef.current = engine;
    setReady(true);
    // Build initial chain
    engine.rebuildChain(effects);
  }, []); // effects captured at arm time is fine; we rebuild on change

  // Rebuild chain when effects change
  useEffect(() => {
    if (engineRef.current?.ready) {
      engineRef.current.rebuildChain(effects);
    }
  }, [effects]);

  // Sync mic gain from store to engine
  useEffect(() => {
    if (engineRef.current?.ready) {
      engineRef.current.setMicGain(micGain);
    }
  }, [micGain, ready]);

  const noteOn = useCallback((midi: number, velocity: number) => {
    engineRef.current?.noteOn(midi, velocity);
  }, []);

  const noteOff = useCallback((midi: number) => {
    engineRef.current?.noteOff(midi);
  }, []);

  const setMic = useCallback(async (deviceId: string) => {
    if (engineRef.current?.ready) {
      await engineRef.current.setMic(deviceId);
    }
  }, []);

  return {
    engine: engineRef.current,
    ready,
    arm,
    noteOn,
    noteOff,
    setMic,
  };
}
