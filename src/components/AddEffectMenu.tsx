import { useState } from 'react';
import { useVocoderStore } from '../state/useVocoderStore';
import { EFFECT_DEFS } from '../audio/effects';
import type { EffectType } from '../types';

const EFFECT_TYPES = Object.keys(EFFECT_DEFS) as EffectType[];

export function AddEffectMenu() {
  const [open, setOpen] = useState(false);
  const addEffect = useVocoderStore((s) => s.addEffect);

  return (
    <div className="add-effect-menu relative self-center">
      <button
        onClick={() => setOpen(!open)}
        className="btn-add flex items-center justify-center w-12 h-12 rounded-lg border border-violet-500/30 hover:border-violet-500/60 bg-violet-500/5 hover:bg-violet-500/10 transition-all"
        title="Add effect"
      >
        <span className="text-xl text-violet-400">+</span>
      </button>

      {open && (
        <div className="add-menu absolute bottom-full left-0 mb-2 p-2 panel neon-border-cyan z-50 min-w-[150px]">
          <div className="text-[9px] uppercase tracking-widest text-cyan-400/60 mb-2 px-1">Add Effect</div>
          {EFFECT_TYPES.map((type) => {
            const def = EFFECT_DEFS[type];
            return (
              <button
                key={type}
                onClick={() => {
                  addEffect(type);
                  setOpen(false);
                }}
                className="effect-option w-full text-left px-2 py-1.5 rounded text-[11px] hover:bg-violet-500/15 flex items-center gap-2 transition-colors"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: def.color }}
                />
                {def.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
