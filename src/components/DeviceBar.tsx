import { useEffect, useState } from 'react';
import { useVocoderStore } from '../state/useVocoderStore';

interface DeviceBarProps {
  onArm: () => void;
  ready: boolean;
  midiInputs: { id: string; name: string }[];
  midiEnabled: boolean;
}

export function DeviceBar({ onArm, ready, midiInputs, midiEnabled }: DeviceBarProps) {
  const armed = useVocoderStore((s) => s.armed);
  const setArmed = useVocoderStore((s) => s.setArmed);
  const micDeviceId = useVocoderStore((s) => s.micDeviceId);
  const setMicDevice = useVocoderStore((s) => s.setMicDevice);
  const midiDeviceId = useVocoderStore((s) => s.midiDeviceId);
  const setMidiDevice = useVocoderStore((s) => s.setMidiDevice);
  const octave = useVocoderStore((s) => s.octave);
  const velocity = useVocoderStore((s) => s.velocity);

  const [micDevices, setMicDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      setMicDevices(devices.filter((d) => d.kind === 'audioinput'));
    });
  }, [ready]);

  const handleArm = async () => {
    if (!armed) {
      await onArm();
      setArmed(true);
    }
  };

  return (
    <div className="device-bar panel flex items-center gap-4 px-4 py-2 flex-wrap">
      {/* ARM button */}
      <button
        onClick={handleArm}
        className={`btn-arm px-5 py-2 rounded-full text-sm ${
          armed
            ? 'bg-magenta/20 text-magenta border border-magenta/50'
            : 'bg-magenta/10 text-magenta/70 border border-magenta/30 hover:bg-magenta/20'
        }`}
        style={{
          color: 'var(--magenta)',
          borderColor: armed ? 'var(--magenta)' : 'rgba(255,46,136,0.3)',
          boxShadow: armed ? '0 0 15px rgba(255,46,136,0.3), inset 0 0 10px rgba(255,46,136,0.1)' : 'none',
        }}
      >
        {armed ? '● ARMED' : '○ ARM'}
      </button>

      {/* Mic selector */}
      <div className="mic-selector flex items-center gap-2">
        <span className="text-[9px] uppercase tracking-widest opacity-40">MIC</span>
        <select
          value={micDeviceId ?? ''}
          onChange={(e) => setMicDevice(e.target.value || null)}
          className="bg-obsidian border border-violet-500/20 rounded px-2 py-1 text-[11px] text-bone/80 outline-none focus:border-violet-500/50"
          style={{ fontFamily: 'var(--font-mono)', background: 'var(--obsidian)' }}
        >
          <option value="">Default</option>
          {micDevices.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || `Mic ${d.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* MIDI selector */}
      <div className="midi-selector flex items-center gap-2">
        <span className="text-[9px] uppercase tracking-widest opacity-40">MIDI</span>
        {midiEnabled ? (
          <select
            value={midiDeviceId ?? ''}
            onChange={(e) => setMidiDevice(e.target.value || null)}
            className="bg-obsidian border border-violet-500/20 rounded px-2 py-1 text-[11px] text-bone/80 outline-none focus:border-violet-500/50"
            style={{ fontFamily: 'var(--font-mono)', background: 'var(--obsidian)' }}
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
          Z/X oct &middot; C/V vel
        </div>
      </div>
    </div>
  );
}
