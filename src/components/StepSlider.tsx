import { useCallback, useMemo, useRef, useState } from 'react';

interface StepSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  color: string;
  onChange: (value: number) => void;
  width?: number;
}

export function StepSlider({
  value,
  min,
  max,
  step,
  label,
  color,
  onChange,
  width = 110,
}: StepSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const range = max - min;
  const stepCount = Math.round(range / step);

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i <= stepCount; i++) out.push(min + i * step);
    return out;
  }, [min, step, stepCount]);

  const clampSnap = useCallback(
    (raw: number) => {
      const snapped = Math.round(raw / step) * step;
      return Math.max(min, Math.min(max, snapped));
    },
    [min, max, step],
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const raw = min + pct * range;
      const next = clampSnap(raw);
      if (next !== value) onChange(next);
    },
    [min, range, clampSnap, value, onChange],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    },
    [updateFromClientX],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    },
    [dragging, updateFromClientX],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      setDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ok
      }
    },
    [],
  );

  const normalized = range === 0 ? 0 : (value - min) / range;
  const thumbLeft = normalized * 100;
  const decimals = step >= 1 ? 0 : 2;
  const displayValue = (value > 0 ? '+' : '') + value.toFixed(decimals);
  const showZeroMark = min < 0 && max > 0;
  const zeroPct = ((0 - min) / range) * 100;

  return (
    <div className="step-slider-group flex flex-col items-center gap-1 select-none" style={{ width }}>
      <div
        ref={trackRef}
        className="step-slider-track relative"
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={`${label}: ${displayValue}`}
        style={{
          width: '100%',
          height: 18,
          cursor: dragging ? 'grabbing' : 'pointer',
          touchAction: 'none',
          position: 'relative',
        }}
      >
        {/* track line */}
        <div
          className="track-line"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            height: 3,
            background: 'linear-gradient(90deg, #1a1228, #2a1f3f, #1a1228)',
            borderRadius: 2,
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.7)',
          }}
        />

        {/* zero mark for bipolar ranges */}
        {showZeroMark && (
          <div
            className="zero-mark"
            style={{
              position: 'absolute',
              left: `${zeroPct}%`,
              top: 0,
              bottom: 0,
              width: 1,
              marginLeft: -0.5,
              background: 'rgba(230,240,255,0.25)',
            }}
          />
        )}

        {/* tick marks */}
        {ticks.map((t, i) => {
          const pct = ((t - min) / range) * 100;
          const isMajor = t === 0 || i === 0 || i === ticks.length - 1;
          return (
            <div
              key={i}
              className="step-tick"
              style={{
                position: 'absolute',
                left: `${pct}%`,
                top: isMajor ? 2 : 5,
                bottom: isMajor ? 2 : 5,
                width: 1,
                marginLeft: -0.5,
                background: isMajor ? color + 'aa' : color + '33',
                pointerEvents: 'none',
              }}
            />
          );
        })}

        {/* thumb */}
        <div
          className="step-thumb"
          style={{
            position: 'absolute',
            left: `${thumbLeft}%`,
            top: '50%',
            width: 10,
            height: 14,
            marginLeft: -5,
            marginTop: -7,
            borderRadius: 2,
            background: `linear-gradient(180deg, ${color}, ${color}88)`,
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: '#0a0712',
            boxShadow: dragging
              ? `0 0 8px ${color}cc`
              : `0 0 4px ${color}66`,
            pointerEvents: 'none',
            transition: dragging ? 'none' : 'box-shadow 0.15s ease',
          }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-[8px] opacity-60 uppercase tracking-wider">{label}</span>
        <span
          className="text-[8px] tabular-nums"
          style={{ color: color + 'cc', fontFamily: 'var(--font-mono, monospace)' }}
        >
          {displayValue}
        </span>
      </div>
    </div>
  );
}
