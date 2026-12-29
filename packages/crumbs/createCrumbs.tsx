import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { BlockBoundary } from './BlockBoundary';
import type { AnySchema, BlocksOf, LayoutOf, SlotOf } from './schema';

/** Containers also receive their children, already drawn and ready to place. */
export type BlockProps<B, Host> = { block: B; host: Host } & (B extends { children: unknown[] }
  ? { children: ReactNode }
  : unknown);

type BlockComponent<B, Host> = ComponentType<BlockProps<B, Host>>;

/** A component, or a component plus a rule for when it has nothing to draw. */
export type BlockDefinition<B, Host> =
  | BlockComponent<B, Host>
  | { component: BlockComponent<B, Host>; isVisible(block: B, host: Host): boolean };

/** One entry per block type. Leaving one out fails the type check. */
export type BlockDefinitions<S extends AnySchema, Host> = {
  [T in keyof BlocksOf<S>]: BlockDefinition<BlocksOf<S>[T], Host>;
};

const MOVE_MS = 400;
const glide = LinearTransition.duration(MOVE_MS).reduceMotion(ReduceMotion.System);
const appear = FadeIn.duration(MOVE_MS).reduceMotion(ReduceMotion.System);

/**
 * Ties a schema to the components that draw it. Call it once, outside any component:
 * createCrumbs(schema).components<Host>({ note: Note, ... })
 */
export function createCrumbs<S extends AnySchema>(schema: S, { gap = 0 }: { gap?: number } = {}) {
  // Two calls, because TypeScript can't infer the schema while you name the host.
  return {
    components: <Host = undefined,>(definitions: BlockDefinitions<S, Host>) =>
      connect<S, Host>(schema, definitions, gap),
  };
}

function connect<S extends AnySchema, Host>(
  schema: S,
  definitions: BlockDefinitions<S, Host>,
  gap: number,
) {
  type Block = { id: string; type: string; children?: Block[] };
  type Definition = {
    component: ComponentType<{ block: Block; host: Host; children?: ReactNode }>;
    isVisible?(block: Block, host: Host): boolean;
  };
  type Slot = SlotOf<S>;
  type Layout = LayoutOf<S>;
  type OnBlockError = (blockId: string, error: Error) => void;
  type Value = { layout: Layout; host: Host; onBlockError: OnBlockError | undefined };

  const Context = createContext<Value | null>(null);

  // TypeScript can't link block.type to its own entry, so the cast lives here and nowhere else.
  const definitionOf = (block: Block): Definition => {
    const definition = definitions[block.type as keyof BlocksOf<S>] as
      Definition | Definition['component'];
    return 'component' in definition ? definition : { component: definition };
  };
  /** A container with nothing to show inside it has nothing to show. */
  const isVisible = (block: Block, host: Host): boolean =>
    (definitionOf(block).isVisible?.(block, host) ?? true) &&
    (block.children?.some((child) => mayShow(child, host)) ?? true);
  const blocksIn = (layout: Layout, slot: Slot) => layout.slots[slot] as unknown as Block[];

  /** Runs outside the error boundary, so a crash counts as visible: drawing it then fails inside one. */
  const mayShow = (block: Block, host: Host): boolean => {
    try {
      return isVisible(block, host);
    } catch {
      return true;
    }
  };

  type ProviderProps = {
    layout: Layout;
    /** What blocks may ask the app for: data and callbacks. */
    host: Host;
    onBlockError?: OnBlockError;
    children: ReactNode;
  };

  function CrumbsProvider({ layout, host, onBlockError, children }: ProviderProps) {
    const value = useMemo(() => ({ layout, host, onBlockError }), [layout, host, onBlockError]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  /**
   * A gap in a React screen that the server fills. The blocks have no wrapper, so they sit
   * beside your own components and share their parent's layout.
   */
  function ServerSlot({ name, fallback = null }: { name: Slot; fallback?: ReactNode }) {
    const value = useContext(Context);
    if (!value) throw new Error('ServerSlot needs a CrumbsProvider above it');
    const { layout, host, onBlockError } = value;

    const blocks = blocksIn(layout, name);
    if (!blocks.some((block) => mayShow(block, host))) return fallback;
    return blocks.map((block) => (
      <Animated.View key={block.id} layout={glide} entering={appear}>
        <SafeBlock block={block} host={host} onBlockError={onBlockError} spaceBelow={gap} />
      </Animated.View>
    ));
  }

  type BlockViewProps = {
    block: Block;
    host: Host;
    onBlockError: OnBlockError | undefined;
    /** Set for a slot's own blocks. Inside a container, the container does the spacing. */
    spaceBelow?: number;
  };

  function SafeBlock(props: BlockViewProps) {
    return (
      <BlockBoundary block={props.block} onError={props.onBlockError}>
        <BlockView {...props} />
      </BlockBoundary>
    );
  }

  /** Owns the space below a block, so a hidden or failed block leaves no gap. */
  function BlockView({ block, host, onBlockError, spaceBelow }: BlockViewProps) {
    if (!isVisible(block, host)) return null;
    const { component: Component } = definitionOf(block);
    const children = block.children?.map((child) => (
      <SafeBlock key={child.id} block={child} host={host} onBlockError={onBlockError} />
    ));
    const content = children ? (
      <Component block={block} host={host}>
        {children}
      </Component>
    ) : (
      <Component block={block} host={host} />
    );
    if (spaceBelow === undefined) return content;
    return (
      <View testID={`block-${block.id}`} style={{ marginBottom: spaceBelow }}>
        {content}
      </View>
    );
  }

  /**
   * Takes the first layout that parses and would show something.
   * Pass them best first: live, then cached, then bundled.
   */
  function pickLayout(candidates: readonly unknown[], host: Host) {
    for (const candidate of candidates) {
      const result = schema.parse(candidate);
      if (!result) continue;
      const layout = result.layout as Layout;
      const slots = schema.slots as readonly Slot[];
      if (slots.some((slot) => blocksIn(layout, slot).some((block) => mayShow(block, host)))) {
        return { layout, skipped: result.skipped };
      }
    }
    return null;
  }

  return { CrumbsProvider, ServerSlot, pickLayout };
}
