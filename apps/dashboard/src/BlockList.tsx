import { MAX_DEPTH } from '@anuraghq/crumbs/schema';
import {
  slotNames,
  type Block,
  type BlockType,
  type Layout,
  type SlotName,
} from '@crumbs/blocks/schema';
import { Fragment, useState, type Dispatch, type DragEvent, type HTMLAttributes } from 'react';
import { catalog, pieceTypes } from './blockCatalog';
import { BlockEditor } from './BlockEditor';
import { everyBlock, topBlocks, type Action } from './draft';
import { Glyph } from './Glyph';

const slotTitles: Record<SlotName, string> = { top: 'Top slot', bottom: 'Bottom slot' };

type Props = {
  layout: Layout;
  dispatch: Dispatch<Action>;
  onAdd(type: BlockType, parent: string): void;
};
type Target = { slot: SlotName; before: string | null };

export function BlockList({ layout, dispatch, onAdd }: Props) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);

  const all = topBlocks(layout);
  const onToggle = (id: string) =>
    setOpenIds((open) =>
      open.has(id) ? new Set([...open].filter((o) => o !== id)) : new Set([...open, id]),
    );
  const shared = { every: everyBlock(layout), openIds, onToggle, onAdd, dispatch };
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
              {layout.slots[slot].map((block) => (
                <BlockRow
                  key={block.id}
                  {...shared}
                  block={block}
                  depth={1}
                  isFirst={block === all[0]}
                  isLast={block === all.at(-1)}
                  isOnly={all.length === 1}
                  zone={dropZone(slot, block.id)}
                  drag={{
                    draggable: true,
                    'data-dragging': dragId === block.id || undefined,
                    onDragStart: (event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      // Firefox starts a drag only when it carries data.
                      event.dataTransfer.setData('text/plain', block.id);
                      setDragId(block.id);
                    },
                    onDragEnd: endDrag,
                  }}
                />
              ))}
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

type RowProps = {
  block: Block;
  /** 1 for a slot's own blocks. */
  depth: number;
  every: Block[];
  openIds: ReadonlySet<string>;
  onToggle(id: string): void;
  onAdd: Props['onAdd'];
  dispatch: Dispatch<Action>;
  isFirst: boolean;
  isLast: boolean;
  isOnly: boolean;
  /** Only the slots' own blocks can be dragged. Pieces in a group use their arrows. */
  zone?: HTMLAttributes<HTMLLIElement>;
  drag?: HTMLAttributes<HTMLDivElement> & { 'data-dragging': true | undefined };
};

function BlockRow({ block, depth, zone, drag, isFirst, isLast, isOnly, ...shared }: RowProps) {
  const { every, openIds, onToggle, onAdd, dispatch } = shared;
  const name = nameOf(block, every);
  const open = openIds.has(block.id);
  return (
    <li data-block={block.id} {...zone}>
      <div className="row" {...drag}>
        <button
          className="name"
          aria-label={`Edit ${name}`}
          aria-expanded={open}
          onClick={() => onToggle(block.id)}
        >
          {name}
        </button>
        <button
          className="icon"
          aria-label={`Move ${name} up`}
          disabled={isFirst}
          onClick={() => dispatch({ type: 'nudge', id: block.id, by: -1 })}
        >
          <Glyph name="up" />
        </button>
        <button
          className="icon"
          aria-label={`Move ${name} down`}
          disabled={isLast}
          onClick={() => dispatch({ type: 'nudge', id: block.id, by: 1 })}
        >
          <Glyph name="down" />
        </button>
        <button
          className="icon"
          aria-label={`Remove ${name}`}
          disabled={isOnly}
          title={isOnly ? 'Home needs at least one block' : undefined}
          onClick={() => dispatch({ type: 'remove', id: block.id })}
        >
          <Glyph name="remove" />
        </button>
      </div>
      {open && (
        <BlockEditor block={block} onEdit={(edited) => dispatch({ type: 'edit', block: edited })} />
      )}
      {open && block.type === 'group' && (
        <div className="pieces">
          <ul aria-label={`Inside ${name}`}>
            {block.children.map((child, index) => (
              <BlockRow
                key={child.id}
                {...shared}
                block={child}
                depth={depth + 1}
                isFirst={index === 0}
                isLast={index === block.children.length - 1}
                isOnly={false}
              />
            ))}
          </ul>
          {/* Any deeper and phones would drop the new piece. */}
          {depth < MAX_DEPTH && (
            <div className="choices">
              {pieceTypes.map((type) => (
                <button
                  key={type}
                  className="pill"
                  aria-label={`Add ${catalog[type].name} to ${name}`}
                  onClick={() => onAdd(type, block.id)}
                >
                  + {catalog[type].name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** "Text", or "Text 2" when there are several, so every button has its own name. */
function nameOf(block: Block, all: Block[]): string {
  const same = all.filter((other) => other.type === block.type);
  const { name } = catalog[block.type];
  return same.length === 1 ? name : `${name} ${same.indexOf(block) + 1}`;
}
