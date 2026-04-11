import { useEffect, useRef, useState } from 'react';
import { useVocoderStore } from '../state/useVocoderStore';
import { useMicLevelImperative } from '../hooks/useMicLevel';

interface MicConfigProps {
  open: boolean;
  onClose: () => void;
  micStream: MediaStream | null;
  onMicChange: (deviceId: string) => Promise<void>;
}

export function MicConfig({ open, onClose, micStream, onMicChange }: MicConfigProps) {
  const micDeviceId = useVocoderStore((s) => s.micDeviceId);
  const setMicDevice = useVocoderStore((s) => s.setMicDevice);
  const micGain = useVocoderStore((s) => s.micGain);
  const setMicGain = useVocoderStore((s) => s.setMicGain);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const gainRef = useRef(micGain);
  gainRef.current = micGain;

  const vuFillRef = useRef<HTMLDivElement>(null);
  const vuCapRef = useRef<HTMLDivElement>(null);
  const dbReadoutRef = useRef<HTMLSpanElement>(null);

  // Peak hold
  const peakRef = useRef(0);
  const peakDecayRef = useRef(0);

  useMicLevelImperative(micStream, gainRef, (dbFS, level) => {
    const fill = vuFillRef.current;
    const cap = vuCapRef.current;
    const db = dbReadoutRef.current;

    if (fill) {
      fill.style.height = `${Math.round(level * 100)}%`;
      // Color by intensity: green → amber → magenta (clipping)
      let color: string;
      if (level < 0.7) {
        color = `rgba(57, 255, 136, ${0.7 + level * 0.3})`;
      } else if (level < 0.9) {
        color = `rgba(255, 169, 77, ${0.85})`;
      } else {
        color = `rgba(255, 46, 136, 1)`;
      }
      fill.style.background = `linear-gradient(to top, ${color}, rgba(21, 247, 255, ${0.4 + level * 0.4}))`;
      fill.style.boxShadow = `0 0 ${6 + level * 18}px ${color}`;
    }

    // Peak hold marker
    if (level > peakRef.current) {
      peakRef.current = level;
      peakDecayRef.current = 0;
    } else {
      peakDecayRef.current += 1;
      if (peakDecayRef.current > 40) {
        peakRef.current = Math.max(0, peakRef.current - 0.008);
      }
    }
    if (cap) {
      cap.style.bottom = `${Math.round(peakRef.current * 100)}%`;
    }

    if (db) {
      db.textContent = isFinite(dbFS) ? `${dbFS.toFixed(1)} dB` : '-∞ dB';
    }
  });

  // Enumerate devices when open
  useEffect(() => {
    if (!open) return;
    navigator.mediaDevices.enumerateDevices().then((d) => {
      setDevices(d.filter((x) => x.kind === 'audioinput'));
    });
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const handleDeviceChange = async (id: string) => {
    setMicDevice(id || null);
    await onMicChange(id);
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="mic-config-backdrop fixed inset-0 z-40"
        style={{ background: 'rgba(5, 3, 14, 0.75)', backdropFilter: 'blur(2px)' }}
        onClick={onClose}
      />

      {/* Popup */}
      <div
        className="mic-config panel fixed z-50"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '440px',
          padding: '24px',
          background: 'var(--obsidian)',
          border: '1px solid rgba(57, 255, 136, 0.35)',
          boxShadow:
            '0 0 40px rgba(57, 255, 136, 0.12), 0 0 80px rgba(57, 255, 136, 0.06), inset 0 0 30px rgba(5, 3, 14, 0.5)',
          borderRadius: '8px',
        }}
      >
        {/* Header */}
        <div className="config-header flex items-center justify-between mb-5">
          <div>
            <h2
              className="config-title text-[16px] font-bold uppercase tracking-widest"
              style={{ fontFamily: 'var(--font-display)', color: 'rgba(57, 255, 136, 0.9)' }}
            >
              MIC CONFIG
            </h2>
            <p className="text-[9px] opacity-40 mt-0.5 tracking-widest uppercase">Source · Gain · Monitor</p>
          </div>
          <button
            onClick={onClose}
            className="config-close text-sm opacity-50 hover:opacity-100 transition-opacity"
            style={{ background: 'none', border: 'none', color: 'var(--bone)', cursor: 'pointer' }}
          >
            &#10005;
          </button>
        </div>

        {/* Body: Controls + VU Meter */}
        <div className="config-body flex gap-5">
          {/* Left column: controls */}
          <div className="config-controls flex-1 flex flex-col gap-4">
            {/* Device selector */}
            <div className="config-field">
              <label className="field-label block text-[9px] uppercase tracking-widest opacity-50 mb-1.5">
                Input Source
              </label>
              <select
                value={micDeviceId ?? ''}
                onChange={(e) => handleDeviceChange(e.target.value)}
                className="config-select w-full px-3 py-2 rounded text-[12px] outline-none"
                style={{
                  background: 'rgba(5, 3, 14, 0.8)',
                  border: '1px solid rgba(57, 255, 136, 0.25)',
                  color: 'var(--bone)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <option value="">Default (System)</option>
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Mic ${d.deviceId.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Gain slider */}
            <div className="config-field">
              <div className="flex items-baseline justify-between mb-1.5">
                <label className="field-label text-[9px] uppercase tracking-widest opacity-50">Input Gain</label>
                <span
                  className="gain-value text-[11px] tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)', color: 'rgba(57, 255, 136, 0.85)' }}
                >
                  {micGain.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.01}
                value={micGain}
                onChange={(e) => setMicGain(parseFloat(e.target.value))}
                className="gain-slider w-full"
                style={{ accentColor: 'rgba(57, 255, 136, 0.9)' }}
              />
              <div className="flex justify-between text-[8px] opacity-30 mt-0.5">
                <span>0x</span>
                <span>1x</span>
                <span>2x</span>
              </div>
            </div>

            {/* Readout */}
            <div className="config-field">
              <label className="field-label block text-[9px] uppercase tracking-widest opacity-50 mb-1.5">
                Level
              </label>
              <span
                ref={dbReadoutRef}
                className="level-readout text-[18px] font-bold tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', color: 'rgba(57, 255, 136, 0.9)' }}
              >
                -∞ dB
              </span>
            </div>

            {/* Tips */}
            <div
              className="config-tips text-[9px] opacity-40 leading-relaxed p-2 rounded"
              style={{ background: 'rgba(5, 3, 14, 0.5)', border: '1px solid rgba(57, 255, 136, 0.08)' }}
            >
              Aim for peaks in the <span style={{ color: 'rgba(57, 255, 136, 0.8)' }}>green</span> /{' '}
              <span style={{ color: 'rgba(255, 169, 77, 0.8)' }}>amber</span> zone (−18 to −6 dB).
              Red means clipping — lower gain.
            </div>
          </div>

          {/* Right column: vertical VU meter */}
          <div className="config-meter flex flex-col items-center gap-2">
            <span className="text-[8px] uppercase tracking-widest opacity-40">VU</span>

            {/* Meter track */}
            <div
              className="vu-track relative"
              style={{
                width: '34px',
                height: '220px',
                borderRadius: '4px',
                background: 'rgba(5, 3, 14, 0.8)',
                border: '1px solid rgba(57, 255, 136, 0.25)',
                overflow: 'hidden',
                boxShadow: 'inset 0 0 8px rgba(0, 0, 0, 0.6)',
              }}
            >
              {/* dB scale marks */}
              {[0, -6, -12, -18, -24, -36, -48, -60].map((db) => {
                const pos = ((db + 60) / 60) * 100;
                return (
                  <div
                    key={db}
                    className="scale-mark absolute left-0 right-0"
                    style={{
                      bottom: `${pos}%`,
                      height: '1px',
                      background: 'rgba(230, 240, 255, 0.15)',
                    }}
                  />
                );
              })}

              {/* Zones */}
              <div
                className="zone-red absolute left-0 right-0"
                style={{ bottom: '90%', height: '10%', background: 'rgba(255, 46, 136, 0.06)' }}
              />
              <div
                className="zone-amber absolute left-0 right-0"
                style={{ bottom: '70%', height: '20%', background: 'rgba(255, 169, 77, 0.04)' }}
              />

              {/* Animated fill */}
              <div
                ref={vuFillRef}
                className="vu-fill absolute left-0 right-0 bottom-0"
                style={{
                  height: '0%',
                  background: 'rgba(57, 255, 136, 0.7)',
                  borderRadius: '3px 3px 0 0',
                  transition: 'none',
                }}
              />

              {/* Peak hold cap */}
              <div
                ref={vuCapRef}
                className="vu-cap absolute left-0 right-0"
                style={{
                  bottom: '0%',
                  height: '2px',
                  background: 'rgba(230, 240, 255, 0.9)',
                  boxShadow: '0 0 4px rgba(230, 240, 255, 0.8)',
                }}
              />
            </div>

            {/* dB labels */}
            <div className="db-labels flex flex-col justify-between h-[220px] absolute text-[7px] opacity-40 tabular-nums" style={{ marginLeft: '60px', fontFamily: 'var(--font-mono)' }}>
              <span>0</span>
              <span>-6</span>
              <span>-12</span>
              <span>-24</span>
              <span>-60</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
