import { slotNames, type Block, type Layout, type SlotName } from '@crumbs/blocks/schema';
import { Fragment, useState, type Dispatch, type DragEvent } from 'react';
import { catalog } from './blockCatalog';
import { BlockEditor } from './BlockEditor';
import { allBlocks, type Action } from './draft';
import { Glyph } from './Glyph';

const slotTitles: Record<SlotName, string> = { top: 'Top slot', bottom: 'Bottom slot' };

type Props = { layout: Layout; dispatch: Dispatch<Action> };
type Target = { slot: SlotName; before: string | null };

export function BlockList({ layout, dispatch }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);

  const all = allBlocks(layout);
  const endDrag = () => {
    setDragId(null);
    setTarget(null);
  };
  const dropZone = (slot: SlotName, before: string | null) => ({
    'data-over': (dragId && target?.slot === slot && target.before === before) || undefined,
    onDragOver: (event: DragEvent) => {
      if (!dragId) return;
      event.preventDefault();
      setTarget({ slot, before });
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (dragId) dispatch({ type: 'drop', id: dragId, slot, before });
      endDrag();
    },
  });

  return (
    <>
      {slotNames.map((slot, index) => (
        <Fragment key={slot}>
          {index > 0 && <p className="native">The app’s own content (bag)</p>}
          <section aria-label={slotTitles[slot]}>
            <h2>{slotTitles[slot]}</h2>
            <ul>
              {layout.slots[slot].map((block) => {
                const name = nameOf(block, all);
                const open = openId === block.id;
                return (
                  <li key={block.id} data-block={block.id} {...dropZone(slot, block.id)}>
                    <div
                      className="row"
                      draggable
                      data-dragging={dragId === block.id || undefined}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = 'move';
                        // Firefox starts a drag only when it carries data.
                        event.dataTransfer.setData('text/plain', block.id);
                        setDragId(block.id);
                      }}
                      onDragEnd={endDrag}
                    >
                      <button
                        className="name"
                        aria-label={`Edit ${name}`}
                        aria-expanded={open}
                        onClick={() => setOpenId(open ? null : block.id)}
                      >
                        {name}
                      </button>
                      <button
                        className="icon"
                        aria-label={`Move ${name} up`}
                        disabled={block === all[0] && slot === slotNames[0]}
                        onClick={() => dispatch({ type: 'nudge', id: block.id, by: -1 })}
                      >
                        <Glyph name="up" />
                      </button>
                      <button
                        className="icon"
                        aria-label={`Move ${name} down`}
                        disabled={block === all.at(-1) && slot === slotNames.at(-1)}
                        onClick={() => dispatch({ type: 'nudge', id: block.id, by: 1 })}
                      >
                        <Glyph name="down" />
                      </button>
                      <button
                        className="icon"
                        aria-label={`Remove ${name}`}
                        disabled={all.length === 1}
                        title={all.length === 1 ? 'Home needs at least one block' : undefined}
                        onClick={() => dispatch({ type: 'remove', id: block.id })}
                      >
                        <Glyph name="remove" />
                      </button>
                    </div>
                    {open && (
                      <BlockEditor
                        block={block}
                        onEdit={(edited) => dispatch({ type: 'edit', block: edited })}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="slot-end" {...dropZone(slot, null)}>
              {layout.slots[slot].length === 0 && 'Empty. Drag a block here, or use its arrows.'}
            </div>
          </section>
        </Fragment>
      ))}
    </>
  );
}

/** "Text", or "Text 2" when there are several, so every button has its own name. */
function nameOf(block: Block, all: Block[]): string {
  const same = all.filter((other) => other.type === block.type);
  const { name } = catalog[block.type];
  return same.length === 1 ? name : `${name} ${same.indexOf(block) + 1}`;
}
