import type { EffectNode } from '../types';
import { EFFECT_DEFS, type EffectParam } from '../audio/effects';
import { useVocoderStore } from '../state/useVocoderStore';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Knob } from './Knob';
import { StepSlider } from './StepSlider';

function ParamControl({
  paramKey,
  param,
  value,
  color,
  onChange,
}: {
  paramKey: string;
  param: EffectParam;
  value: number;
  color: string;
  onChange: (key: string, value: number) => void;
}) {
  const v = value ?? param.default;
  if (param.control === 'step-slider') {
    return (
      <StepSlider
        value={v}
        min={param.min}
        max={param.max}
        step={param.step}
        label={param.label}
        color={color}
        onChange={(next) => onChange(paramKey, next)}
      />
    );
  }
  return (
    <Knob
      value={v}
      min={param.min}
      max={param.max}
      step={param.step}
      label={param.label}
      color={color}
      onChange={(next) => onChange(paramKey, next)}
    />
  );
}

interface EffectPedalProps {
  effect: EffectNode;
}

export function EffectPedal({ effect }: EffectPedalProps) {
  const toggleEffect = useVocoderStore((s) => s.toggleEffect);
  const removeEffect = useVocoderStore((s) => s.removeEffect);
  const updateEffectParam = useVocoderStore((s) => s.updateEffectParam);
  const toggleVisual = useVocoderStore((s) => s.toggleVisual);
  const def = EFFECT_DEFS[effect.type];

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: effect.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (effect.visual === 'bulb') {
    return (
      <div ref={setNodeRef} style={style} {...attributes}>
        <BulbVisual
          effect={effect}
          def={def}
          onToggle={() => toggleEffect(effect.id)}
          onRemove={() => removeEffect(effect.id)}
          onParamChange={(k, v) => updateEffectParam(effect.id, k, v)}
          onToggleVisual={() => toggleVisual(effect.id)}
          dragListeners={listeners}
        />
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <PedalVisual
        effect={effect}
        def={def}
        onToggle={() => toggleEffect(effect.id)}
        onRemove={() => removeEffect(effect.id)}
        onParamChange={(k, v) => updateEffectParam(effect.id, k, v)}
        onToggleVisual={() => toggleVisual(effect.id)}
        dragListeners={listeners}
      />
    </div>
  );
}

interface VisualProps {
  effect: EffectNode;
  def: (typeof EFFECT_DEFS)[keyof typeof EFFECT_DEFS];
  onToggle: () => void;
  onRemove: () => void;
  onParamChange: (key: string, val: number) => void;
  onToggleVisual: () => void;
  dragListeners: Record<string, unknown> | undefined;
}

function PedalVisual({ effect, def, onToggle, onRemove, onParamChange, onToggleVisual, dragListeners }: VisualProps) {
  const paramEntries = Object.entries(def.params);

  return (
    <div
      className={`pedal-visual pedal-box flex flex-col items-center gap-2 p-3 w-[130px] ${
        effect.enabled ? '' : 'disabled'
      }`}
      style={{
        background: `linear-gradient(180deg, ${effect.enabled ? def.color + '22' : '#0b081822'}, ${effect.enabled ? def.color + '08' : '#0b081808'})`,
        border: `1px solid ${effect.enabled ? def.color + '55' : '#1a152855'}`,
      }}
    >
      {/* Drag handle */}
      <div
        className="drag-handle w-full flex items-center justify-between cursor-grab active:cursor-grabbing"
        {...dragListeners}
      >
        <span className="text-[9px] uppercase tracking-widest opacity-40">&#9776;</span>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleVisual(); }}
          className="text-[8px] opacity-30 hover:opacity-60"
          title="Switch visual"
        >
          &#9673;
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="text-[9px] opacity-30 hover:opacity-80 text-red-400"
          title="Remove"
        >
          &#10005;
        </button>
      </div>

      {/* LED + label */}
      <button onClick={onToggle} className="flex items-center gap-2 w-full justify-center">
        <div className={effect.enabled ? 'led-on' : 'led-off'} />
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ fontFamily: 'var(--font-display)', color: effect.enabled ? def.color : '#444' }}
        >
          {effect.label}
        </span>
      </button>

      {/* Controls */}
      <div className="knobs-row flex flex-wrap gap-2 justify-center items-end w-full">
        {paramEntries.map(([key, param]) => (
          <ParamControl
            key={key}
            paramKey={key}
            param={param}
            value={effect.params[key]}
            color={def.color}
            onChange={onParamChange}
          />
        ))}
      </div>

      {/* Footswitch */}
      <button
        onClick={onToggle}
        className="footswitch mt-1 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all"
        style={{
          borderColor: effect.enabled ? def.color + '88' : '#1a1528',
          background: effect.enabled
            ? `radial-gradient(circle, ${def.color}33, ${def.color}11)`
            : '#0a0712',
          boxShadow: effect.enabled
            ? `0 0 12px ${def.color}44`
            : 'none',
        }}
      >
        <div
          className="w-6 h-6 rounded-full"
          style={{
            background: effect.enabled
              ? `radial-gradient(circle at 35% 35%, ${def.color}88, ${def.color}44)`
              : '#151020',
          }}
        />
      </button>
    </div>
  );
}

function BulbVisual({ effect, def, onToggle, onRemove, onParamChange, onToggleVisual, dragListeners }: VisualProps) {
  const paramEntries = Object.entries(def.params);

  return (
    <div
      className={`bulb-visual pedal-box flex flex-col items-center gap-2 p-3 w-[130px] ${
        effect.enabled ? '' : 'disabled'
      }`}
      style={{
        background: 'linear-gradient(180deg, #0f0a1e, #080514)',
        border: `1px solid ${effect.enabled ? '#ffa94d33' : '#1a152822'}`,
      }}
    >
      {/* Drag handle */}
      <div
        className="drag-handle w-full flex items-center justify-between cursor-grab active:cursor-grabbing"
        {...dragListeners}
      >
        <span className="text-[9px] uppercase tracking-widest opacity-40">&#9776;</span>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleVisual(); }}
          className="text-[8px] opacity-30 hover:opacity-60"
          title="Switch visual"
        >
          &#9673;
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="text-[9px] opacity-30 hover:opacity-80 text-red-400"
          title="Remove"
        >
          &#10005;
        </button>
      </div>

      {/* Edison bulb */}
      <button onClick={onToggle} className="bulb-container relative flex flex-col items-center">
        <svg width="44" height="60" viewBox="0 0 44 60" className="bulb-svg">
          {/* Brass base */}
          <rect x="14" y="46" width="16" height="14" rx="2" fill="#8B7355" />
          <rect x="16" y="48" width="12" height="2" fill="#A0885D" />
          <rect x="16" y="52" width="12" height="2" fill="#A0885D" />
          {/* Glass envelope */}
          <ellipse
            cx="22"
            cy="28"
            rx="18"
            ry="22"
            fill={effect.enabled ? '#ffa94d08' : '#05030e'}
            stroke={effect.enabled ? '#ffa94d44' : '#1a1528'}
            strokeWidth="1"
          />
          {/* Filament */}
          <path
            d="M 16 34 Q 18 20 22 24 Q 26 28 28 16 Q 24 26 22 22 Q 20 18 16 34"
            fill="none"
            stroke={effect.enabled ? '#ffa94d' : '#2a2030'}
            strokeWidth={effect.enabled ? 1.5 : 0.8}
            style={{
              filter: effect.enabled ? 'drop-shadow(0 0 4px #ffa94d) drop-shadow(0 0 8px #ffa94d88)' : 'none',
              animation: effect.enabled ? 'bulb-glow 3s ease-in-out infinite' : 'none',
            }}
          />
        </svg>
        <span
          className="text-[10px] font-semibold uppercase tracking-wider mt-1"
          style={{ fontFamily: 'var(--font-display)', color: effect.enabled ? '#ffa94d' : '#444' }}
        >
          {effect.label}
        </span>
      </button>

      {/* Controls */}
      <div className="knobs-row flex flex-wrap gap-2 justify-center items-end w-full">
        {paramEntries.map(([key, param]) => (
          <ParamControl
            key={key}
            paramKey={key}
            param={param}
            value={effect.params[key]}
            color={def.color}
            onChange={onParamChange}
          />
        ))}
      </div>
    </div>
  );
}
