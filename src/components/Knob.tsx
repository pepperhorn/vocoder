import { useCallback, useRef, useState } from 'react';

interface KnobProps {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  color: string;
  onChange: (value: number) => void;
}

const SWEEP_DEG = 270;
const START_DEG = -135;
const DEFAULT_SENSITIVITY_PX = 180;

export function Knob({ value, min, max, step, label, color, onChange }: KnobProps) {
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);
  const startVal = useRef(value);
  const range = max - min;

  const clampAndSnap = useCallback(
    (raw: number) => {
      let v = Math.max(min, Math.min(max, raw));
      if (step > 0) v = Math.round(v / step) * step;
      const decimals = step >= 1 ? 0 : (step.toString().split('.')[1]?.length ?? 2);
      return parseFloat(v.toFixed(decimals));
    },
    [min, max, step],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(true);
      startY.current = e.clientY;
      startVal.current = value;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [value],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      const deltaY = startY.current - e.clientY;
      const sensitivity = e.shiftKey ? DEFAULT_SENSITIVITY_PX * 5 : DEFAULT_SENSITIVITY_PX;
      const delta = (deltaY / sensitivity) * range;
      const next = clampAndSnap(startVal.current + delta);
      if (next !== value) onChange(next);
    },
    [dragging, range, clampAndSnap, value, onChange],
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

  const handleDoubleClick = useCallback(() => {
    const mid = clampAndSnap((min + max) / 2);
    onChange(mid);
  }, [min, max, clampAndSnap, onChange]);

  const normalized = range === 0 ? 0 : (value - min) / range;
  const rotation = START_DEG + normalized * SWEEP_DEG;
  const decimals = step >= 1 ? 0 : 2;
  const displayValue = value.toFixed(decimals);

  return (
    <div className="knob-group flex flex-col items-center gap-0.5 select-none">
      <div
        className="knob-control"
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
        onDoubleClick={handleDoubleClick}
        title={`${label}: ${displayValue} (drag vertically, shift = fine, double-click = center)`}
        style={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 30%, #4a3f6a, #1a1228 70%)',
          borderWidth: 2,
          borderStyle: 'solid',
          borderColor: color + '55',
          cursor: dragging ? 'grabbing' : 'grab',
          position: 'relative',
          touchAction: 'none',
          boxShadow: dragging
            ? `0 0 8px ${color}88, inset 0 1px 2px rgba(0,0,0,0.5)`
            : 'inset 0 1px 2px rgba(0,0,0,0.5)',
          transition: dragging ? 'none' : 'box-shadow 0.15s ease',
        }}
      >
        <div
          className="knob-pointer-wrap"
          style={{
            position: 'absolute',
            inset: 0,
            transform: `rotate(${rotation}deg)`,
          }}
        >
          <div
            className="knob-indicator"
            style={{
              position: 'absolute',
              left: '50%',
              top: 3,
              width: 2,
              height: 9,
              marginLeft: -1,
              background: color,
              borderRadius: 1,
              boxShadow: `0 0 4px ${color}cc`,
            }}
          />
        </div>
      </div>
      <span className="knob-label text-[8px] opacity-60 uppercase tracking-wider">{label}</span>
      <span
        className="knob-value text-[8px] tabular-nums"
        style={{ color: color + 'cc', fontFamily: 'var(--font-mono, monospace)' }}
      >
        {displayValue}
      </span>
    </div>
  );
}
