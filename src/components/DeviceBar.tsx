import { useRef, useState } from 'react';
import { useVocoderStore } from '../state/useVocoderStore';
import { useMicLevelDOM } from '../hooks/useMicLevel';
import { MicConfig } from './MicConfig';

interface DeviceBarProps {
  onArm: () => void;
  ready: boolean;
  midiInputs: { id: string; name: string }[];
  midiEnabled: boolean;
  micStream: MediaStream | null;
  onMicChange: (deviceId: string) => Promise<void>;
}

export function DeviceBar({ onArm, ready: _ready, midiInputs, midiEnabled, micStream, onMicChange }: DeviceBarProps) {
  const armed = useVocoderStore((s) => s.armed);
  const setArmed = useVocoderStore((s) => s.setArmed);
  const midiDeviceId = useVocoderStore((s) => s.midiDeviceId);
  const setMidiDevice = useVocoderStore((s) => s.setMidiDevice);
  const octave = useVocoderStore((s) => s.octave);
  const velocity = useVocoderStore((s) => s.velocity);
  const micGain = useVocoderStore((s) => s.micGain);

  const micLedRef = useRef<HTMLDivElement | null>(null);
  const micLabelRef = useRef<HTMLSpanElement | null>(null);
  const micBarRef = useRef<HTMLDivElement | null>(null);

  // Keep gain in a ref for the imperative hook
  const gainRef = useRef(micGain);
  gainRef.current = micGain;

  useMicLevelDOM(micStream, gainRef, micLedRef, micLabelRef, micBarRef);

  const [configOpen, setConfigOpen] = useState(false);

  const handleArm = async () => {
    if (!armed) {
      await onArm();
      setArmed(true);
    }
  };

  return (
    <>
      <div className="device-bar panel flex items-center gap-4 px-4 py-2 flex-wrap">
        {/* ARM button */}
        <button
          onClick={handleArm}
          className="btn-arm px-5 py-2 rounded-full text-sm"
          style={{
            color: 'var(--magenta)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: armed ? 'var(--magenta)' : 'rgba(255,46,136,0.3)',
            background: armed ? 'rgba(255, 46, 136, 0.15)' : 'rgba(255, 46, 136, 0.05)',
            boxShadow: armed
              ? '0 0 15px rgba(255,46,136,0.3), inset 0 0 10px rgba(255,46,136,0.1)'
              : 'none',
          }}
        >
          {armed ? '● ARMED' : '○ ARM'}
        </button>

        {/* Mic indicator — click to open config */}
        <button
          onClick={() => setConfigOpen(true)}
          className="mic-indicator-btn flex items-center gap-1.5 px-2 py-1 rounded transition-colors"
          style={{
            background: 'transparent',
            border: '1px solid rgba(57, 255, 136, 0.15)',
            cursor: 'pointer',
          }}
          title="Click to configure mic"
        >
          <div
            ref={micLedRef}
            className="mic-led w-2.5 h-2.5 rounded-full"
            style={{ background: 'rgba(57, 255, 136, 0.15)' }}
          />
          <span
            ref={micLabelRef}
            className="mic-level-label text-[10px] font-bold uppercase tracking-widest"
            style={{ fontFamily: 'var(--font-display)', color: 'rgba(57, 255, 136, 0.35)' }}
          >
            MIC
          </span>
          {/* Small horizontal VU bar */}
          <div
            className="mic-meter-track relative w-16 h-1 rounded-full overflow-hidden ml-1"
            style={{
              background: 'rgba(57, 255, 136, 0.08)',
              border: '1px solid rgba(57, 255, 136, 0.15)',
            }}
          >
            <div
              ref={micBarRef}
              className="mic-meter-fill absolute top-0 left-0 h-full"
              style={{
                width: '0%',
                background:
                  'linear-gradient(90deg, rgba(57, 255, 136, 0.7), rgba(21, 247, 255, 0.7))',
              }}
            />
          </div>
          <span className="text-[9px] opacity-40 ml-1">⚙</span>
        </button>

        {/* MIDI selector */}
        <div className="midi-selector flex items-center gap-2">
          <span className="text-[9px] uppercase tracking-widest opacity-40">MIDI</span>
          {midiEnabled ? (
            <select
              value={midiDeviceId ?? ''}
              onChange={(e) => setMidiDevice(e.target.value || null)}
              className="bg-obsidian border rounded px-2 py-1 text-[11px] outline-none"
              style={{
                fontFamily: 'var(--font-mono)',
                background: 'var(--obsidian)',
                borderColor: 'rgba(138,43,226,0.2)',
                color: 'rgba(230,240,255,0.8)',
              }}
            >
              <option value="">Keyboard only</option>
              {midiInputs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-[10px] opacity-30">No Web MIDI</span>
          )}
        </div>

        {/* Octave / Velocity readout */}
        <div className="readouts flex items-center gap-3 ml-auto">
          <div className="flex items-center gap-1">
            <span className="text-[9px] uppercase tracking-widest opacity-40">OCT</span>
            <span className="text-[13px] neon-text-cyan" style={{ fontFamily: 'var(--font-mono)' }}>
              {octave}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] uppercase tracking-widest opacity-40">VEL</span>
            <span className="text-[13px] neon-text-amber" style={{ fontFamily: 'var(--font-mono)' }}>
              {velocity}
            </span>
          </div>
          <div className="modifier-hints text-[8px] opacity-25 leading-tight">
            Z/X oct · C/V vel
          </div>
        </div>
      </div>

      <MicConfig
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        micStream={micStream}
        onMicChange={onMicChange}
      />
    </>
  );
}
