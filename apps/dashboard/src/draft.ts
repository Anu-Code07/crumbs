import {
  slotNames,
  type Block,
  type Layout,
  type SlotName,
  type ThemeName,
} from '@crumbs/blocks/schema';

export type Action =
  /** Goes to the end of a group, or of the last slot when no parent is given. */
  | { type: 'add'; block: Block; parent?: string }
  | { type: 'edit'; block: Block }
  | { type: 'remove'; id: string }
  /** The arrow buttons. The slots act as one list, so a block can cross from one to the next. */
  | { type: 'nudge'; id: string; by: -1 | 1 }
  /** Drag and drop. A null "before" means the end of the slot. */
  | { type: 'drop'; id: string; slot: SlotName; before: string | null }
  | { type: 'theme'; theme: ThemeName }
  | { type: 'replace'; layout: Layout }
  /** Starts over from a layout nobody here has edited, so there is nothing to undo. */
  | { type: 'open'; layout: Layout }
  | { type: 'undo' };

export type History = {
  past: Layout[];
  present: Layout;
  /** The block being typed in, so a whole edit is one undo step. */
  editing: string | null;
};

const UNDO_LIMIT = 100;

export const start = (layout: Layout): History => ({ past: [], present: layout, editing: null });

/** The slots' own blocks, in screen order. */
export const topBlocks = (layout: Layout): Block[] =>
  slotNames.flatMap((slot) => layout.slots[slot]);

const withChildren = (block: Block): Block[] =>
  block.type === 'group' ? [block, ...block.children.flatMap(withChildren)] : [block];

/** Every block, including those inside groups. */
export const everyBlock = (layout: Layout): Block[] => topBlocks(layout).flatMap(withChildren);

export function reduce(history: History, action: Action): History {
  const { past, present } = history;
  if (action.type === 'undo') {
    const previous = past.at(-1);
    return previous ? { past: past.slice(0, -1), present: previous, editing: null } : history;
  }
  if (action.type === 'open') return start(action.layout);
  const next = change(present, action);
  if (next === present) return history;

  const editing = action.type === 'edit' ? action.block.id : null;
  const sameEdit = editing !== null && editing === history.editing;
  return {
    past: sameEdit ? past : [...past, present].slice(-UNDO_LIMIT),
    present: next,
    editing,
  };
}

/** Returns the same object when nothing changed. */
function change(layout: Layout, action: Exclude<Action, { type: 'undo' | 'open' }>): Layout {
  switch (action.type) {
    case 'add': {
      const { block, parent } = action;
      if (!parent) return withSlot(layout, 'bottom', [...layout.slots.bottom, block]);
      return mapLists(layout, (blocks) =>
        blocks.map((group) =>
          group.id === parent && group.type === 'group'
            ? { ...group, children: [...group.children, block] }
            : group,
        ),
      );
    }
    case 'edit':
      return mapLists(layout, (blocks) =>
        blocks.map((block) => (block.id === action.block.id ? action.block : block)),
      );
    case 'remove':
      // The app refuses an empty layout, so the draft can't become one.
      return topBlocks(layout).length === 1 && topBlocks(layout)[0]?.id === action.id
        ? layout
        : without(layout, action.id);
    case 'nudge':
      return nudge(layout, action.id, action.by);
    case 'drop':
      return action.before === action.id
        ? layout
        : place(layout, action.id, action.slot, action.before);
    case 'theme':
      return action.theme === layout.theme ? layout : { ...layout, theme: action.theme };
    case 'replace':
      return action.layout;
  }
}

function nudge(layout: Layout, id: string, by: -1 | 1): Layout {
  const slotIndex = slotNames.findIndex((name) => layout.slots[name].some((b) => b.id === id));
  const slot = slotNames[slotIndex];
  if (!slot) return nudgeInGroup(layout, id, by);
  const blocks = layout.slots[slot];
  const index = blocks.findIndex((b) => b.id === id);

  if (blocks[index + by]) {
    const before = by === 1 ? blocks[index + 2] : blocks[index - 1];
    return place(layout, id, slot, before?.id ?? null);
  }
  const nextSlot = slotNames[slotIndex + by];
  if (!nextSlot) return layout;
  return place(layout, id, nextSlot, by === 1 ? (layout.slots[nextSlot][0]?.id ?? null) : null);
}

/** Inside a group, a piece stays in its group. */
function nudgeInGroup(layout: Layout, id: string, by: -1 | 1): Layout {
  const indexIn = (blocks: Block[]) => blocks.findIndex((block) => block.id === id);
  const siblings = everyBlock(layout).flatMap((block) =>
    block.type === 'group' && indexIn(block.children) !== -1 ? [block.children] : [],
  )[0];
  if (!siblings?.[indexIn(siblings) + by]) return layout;
  return mapLists(layout, (blocks) => {
    const from = indexIn(blocks);
    const block = blocks[from];
    const neighbour = blocks[from + by];
    if (!block || !neighbour) return blocks;
    return blocks.with(from, neighbour).with(from + by, block);
  });
}

function place(layout: Layout, id: string, slot: SlotName, before: string | null): Layout {
  const block = topBlocks(layout).find((b) => b.id === id);
  if (!block) return layout;
  const rest = without(layout, id);
  const target = rest.slots[slot];
  const found = target.findIndex((b) => b.id === before);
  const index = found === -1 ? target.length : found;
  return withSlot(rest, slot, [...target.slice(0, index), block, ...target.slice(index)]);
}

const without = (layout: Layout, id: string) =>
  mapLists(layout, (blocks) => blocks.filter((block) => block.id !== id));

const withSlot = (layout: Layout, slot: SlotName, blocks: Block[]): Layout => ({
  ...layout,
  slots: { ...layout.slots, [slot]: blocks },
});

/** Applies a change to every list of blocks: each slot, and each group's children. */
function mapLists(layout: Layout, change: (blocks: Block[]) => Block[]): Layout {
  const deep = (blocks: Block[]): Block[] =>
    change(blocks).map((block) =>
      block.type === 'group' ? { ...block, children: deep(block.children) } : block,
    );
  return { ...layout, slots: { top: deep(layout.slots.top), bottom: deep(layout.slots.bottom) } };
}
