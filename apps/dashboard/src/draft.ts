import {
  slotNames,
  type Block,
  type Layout,
  type SlotName,
  type ThemeName,
} from '@crumbs/blocks/schema';

export type Action =
  | { type: 'add'; block: Block }
  | { type: 'edit'; block: Block }
  | { type: 'remove'; id: string }
  /** The arrow buttons. The slots act as one list, so a block can cross from one to the next. */
  | { type: 'nudge'; id: string; by: -1 | 1 }
  /** Drag and drop. A null "before" means the end of the slot. */
  | { type: 'drop'; id: string; slot: SlotName; before: string | null }
  | { type: 'theme'; theme: ThemeName }
  | { type: 'replace'; layout: Layout }
  | { type: 'undo' };

export type History = {
  past: Layout[];
  present: Layout;
  /** The block being typed in, so a whole edit is one undo step. */
  editing: string | null;
};

const UNDO_LIMIT = 100;

export const start = (layout: Layout): History => ({ past: [], present: layout, editing: null });

export const allBlocks = (layout: Layout): Block[] =>
  slotNames.flatMap((slot) => layout.slots[slot]);

export function reduce(history: History, action: Action): History {
  const { past, present } = history;
  if (action.type === 'undo') {
    const previous = past.at(-1);
    return previous ? { past: past.slice(0, -1), present: previous, editing: null } : history;
  }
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
function change(layout: Layout, action: Exclude<Action, { type: 'undo' }>): Layout {
  switch (action.type) {
    case 'add':
      return withSlot(layout, 'bottom', [...layout.slots.bottom, action.block]);
    case 'edit':
      return mapSlots(layout, (blocks) =>
        blocks.map((block) => (block.id === action.block.id ? action.block : block)),
      );
    case 'remove':
      // The app refuses an empty layout, so the draft can't become one.
      return allBlocks(layout).length > 1 ? without(layout, action.id) : layout;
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
  if (!slot) return layout;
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

function place(layout: Layout, id: string, slot: SlotName, before: string | null): Layout {
  const block = allBlocks(layout).find((b) => b.id === id);
  if (!block) return layout;
  const rest = without(layout, id);
  const target = rest.slots[slot];
  const found = target.findIndex((b) => b.id === before);
  const index = found === -1 ? target.length : found;
  return withSlot(rest, slot, [...target.slice(0, index), block, ...target.slice(index)]);
}

const without = (layout: Layout, id: string) =>
  mapSlots(layout, (blocks) => blocks.filter((block) => block.id !== id));

const withSlot = (layout: Layout, slot: SlotName, blocks: Block[]): Layout => ({
  ...layout,
  slots: { ...layout.slots, [slot]: blocks },
});

const mapSlots = (layout: Layout, change: (blocks: Block[]) => Block[]): Layout => ({
  ...layout,
  slots: { top: change(layout.slots.top), bottom: change(layout.slots.bottom) },
});
