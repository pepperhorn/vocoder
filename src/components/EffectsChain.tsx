import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useVocoderStore } from '../state/useVocoderStore';
import { EffectPedal } from './EffectPedal';
import { AddEffectMenu } from './AddEffectMenu';

export function EffectsChain() {
  const effects = useVocoderStore((s) => s.effects);
  const reorderEffects = useVocoderStore((s) => s.reorderEffects);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = effects.findIndex((e) => e.id === active.id);
    const newIndex = effects.findIndex((e) => e.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderEffects(oldIndex, newIndex);
    }
  };

  return (
    <div className="effects-chain panel p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] uppercase tracking-widest neon-text-amber" style={{ fontFamily: 'var(--font-display)' }}>
          Signal Chain
        </span>
        <div className="flex-1 h-px bg-gradient-to-r from-amber-500/30 to-transparent" />
      </div>

      <div className="flex items-start gap-1 overflow-x-auto pb-2">
        {/* Vocoder head node — non-removable */}
        <div className="vocoder-head flex flex-col items-center gap-1 p-3 w-[80px] shrink-0">
          <div className="led-on" />
          <span
            className="text-[10px] font-bold uppercase tracking-widest neon-text-cyan"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            VOC
          </span>
          <span className="text-[8px] opacity-30">16-band</span>
        </div>

        {/* Arrow */}
        <div className="chain-arrow flex items-center self-center text-violet-500/40 text-lg shrink-0">&#9654;</div>

        {/* Sortable effects */}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={effects.map((e) => e.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex items-start gap-1">
              {effects.map((effect, i) => (
                <div key={effect.id} className="flex items-start">
                  <EffectPedal effect={effect} />
                  {i < effects.length - 1 && (
                    <div className="chain-arrow flex items-center self-center text-violet-500/30 text-sm mx-0.5 shrink-0">
                      &#9654;
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {/* Arrow */}
        <div className="chain-arrow flex items-center self-center text-violet-500/40 text-lg shrink-0 mx-1">&#9654;</div>

        {/* Add button */}
        <AddEffectMenu />

        {/* Master out indicator */}
        <div className="chain-arrow flex items-center self-center text-violet-500/40 text-lg shrink-0 mx-1">&#9654;</div>
        <div className="master-out flex flex-col items-center gap-1 p-3 w-[80px] shrink-0">
          <div className="led-on" style={{ background: 'var(--magenta)', boxShadow: '0 0 4px var(--magenta), 0 0 10px rgba(255,46,136,0.5)' }} />
          <span
            className="text-[10px] font-bold uppercase tracking-widest neon-text-magenta"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            OUT
          </span>
        </div>
      </div>
    </div>
  );
}
