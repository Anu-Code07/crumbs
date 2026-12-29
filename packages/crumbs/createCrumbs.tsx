import {
  createContext,
  Fragment,
  useContext,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { BlockBoundary } from './BlockBoundary';
import { liveLayoutHook } from './live';
import { ProblemNote } from './ProblemNote';
import type { AnySchema, BlocksOf, LayoutOf, RefusalReason, Skipped, SlotOf } from './schema';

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

export type BlockFailure = { blockId: string; blockType: string; error: Error };

/** Why pickLayout passed over a candidate. */
export type Refusal = {
  index: number;
  reason: RefusalReason | 'nothing-visible';
  skipped: Skipped[];
};

/** The host can be left out when blocks don't need one. */
export type HostProp<Host> = undefined extends Host ? { host?: Host } : { host: Host };
type PickArgs<Host> = undefined extends Host
  ? [host?: Host, onRefused?: (refusal: Refusal) => void]
  : [host: Host, onRefused?: (refusal: Refusal) => void];

const nothingSkipped: readonly Skipped[] = [];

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
  type OnBlockError = (failure: BlockFailure) => void;
  type Value = {
    layout: Layout;
    host: Host;
    onBlockError: OnBlockError | undefined;
    skipped: readonly Skipped[];
    showProblems: boolean;
  };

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
    onBlockError?: OnBlockError;
    /** What parsing dropped, for showProblems to draw. */
    skipped?: readonly Skipped[];
    /** Draws a note for each skipped or crashed block. Meant for __DEV__, never for users. */
    showProblems?: boolean;
    children: ReactNode;
  } & HostProp<Host>;

  /**
   * The host is what blocks may ask the app for: data and callbacks. Keep the same object
   * between renders unless it really changed, because a new one redraws every block.
   */
  function CrumbsProvider({
    layout,
    onBlockError,
    skipped = nothingSkipped,
    showProblems = false,
    children,
    ...rest
  }: ProviderProps) {
    const host = rest.host as Host;
    const value = useMemo(
      () => ({ layout, host, onBlockError, skipped, showProblems }),
      [layout, host, onBlockError, skipped, showProblems],
    );
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  /**
   * A gap in a React screen that the server fills. The blocks have no wrapper, so they sit
   * beside your own components and share their parent's layout.
   */
  function ServerSlot({ name, fallback = null }: { name: Slot; fallback?: ReactNode }) {
    const value = useContext(Context);
    if (!value) throw new Error('ServerSlot needs a CrumbsProvider above it');
    const { layout, host, onBlockError, skipped, showProblems } = value;
    const [crashes, setCrashes] = useState<Crashes>({ layout, host, ids: [] });
    // Crashes count only for what they were drawn from. New data deserves a fresh try.
    const crashed = crashes.layout === layout && crashes.host === host ? crashes.ids : [];

    const blocks = blocksIn(layout, name);
    const notes = showProblems
      ? skipped
          .filter((skip) => skip.slot === name)
          .map(({ message, path }) => <ProblemNote key={`skip-${path.join('-')}`} text={message} />)
      : [];
    // With problems on, crashed blocks stay, because their notes are drawn in their place.
    const keepCrashed = showProblems && crashed.length > 0;
    if (
      !keepCrashed &&
      !blocks.some((block) => !crashed.includes(block.id) && mayShow(block, host))
    ) {
      return notes.length > 0
        ? [...notes, <Fragment key="fallback">{fallback}</Fragment>]
        : fallback;
    }
    const onCrash = (id: string) =>
      setCrashes((before) => ({
        layout,
        host,
        ids: before.layout === layout && before.host === host ? [...before.ids, id] : [id],
      }));
    const drawn = blocks.map((block) => (
      <Animated.View key={block.id} layout={glide} entering={appear}>
        <SafeBlock
          block={block}
          host={host}
          onBlockError={onBlockError}
          onCrash={onCrash}
          showProblems={showProblems}
          spaceBelow={gap}
        />
      </Animated.View>
    ));
    return [...notes, ...drawn];
  }

  type Crashes = { layout: Layout; host: Host; ids: string[] };
  type BlockViewProps = {
    block: Block;
    host: Host;
    onBlockError: OnBlockError | undefined;
    showProblems: boolean;
    /** Set for a slot's own blocks. Inside a container, the container does the spacing. */
    spaceBelow?: number;
  };

  function SafeBlock({ onCrash, ...props }: BlockViewProps & { onCrash?(id: string): void }) {
    const { block, host, onBlockError, showProblems } = props;
    return (
      <BlockBoundary
        drawnFrom={[block, host]}
        renderError={
          showProblems
            ? ({ message }) => (
                <ProblemNote text={`${block.type} "${block.id}" crashed: ${message}`} />
              )
            : undefined
        }
        onError={(error) => {
          onCrash?.(block.id);
          onBlockError?.({ blockId: block.id, blockType: block.type, error });
        }}
      >
        <BlockView {...props} />
      </BlockBoundary>
    );
  }

  /** Owns the space below a block, so a hidden or failed block leaves no gap. */
  function BlockView({ block, host, onBlockError, showProblems, spaceBelow }: BlockViewProps) {
    if (!isVisible(block, host)) return null;
    const { component: Component } = definitionOf(block);
    const children = block.children?.map((child) => (
      <SafeBlock
        key={child.id}
        block={child}
        host={host}
        onBlockError={onBlockError}
        showProblems={showProblems}
      />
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
   * Takes the first layout that parses and would show something. Pass them best first:
   * live, then cached, then bundled. Returns null when none works.
   */
  function pickLayout(candidates: readonly unknown[], ...args: PickArgs<Host>) {
    const [maybeHost, onRefused] = args;
    const host = maybeHost as Host;
    for (const [index, candidate] of candidates.entries()) {
      const result = schema.parse(candidate);
      if (!result.ok) {
        onRefused?.({ index, reason: result.reason, skipped: result.skipped });
        continue;
      }
      const layout = result.layout as Layout;
      const slots = schema.slots as readonly Slot[];
      if (slots.some((slot) => blocksIn(layout, slot).some((block) => mayShow(block, host)))) {
        return { layout, skipped: result.skipped, index };
      }
      onRefused?.({ index, reason: 'nothing-visible', skipped: result.skipped });
    }
    return null;
  }

  const useLiveLayout = liveLayoutHook<Layout, Host>((candidate, host, onRefused) =>
    pickLayout([candidate], ...([host, onRefused] as unknown as PickArgs<Host>)),
  );

  return { CrumbsProvider, ServerSlot, pickLayout, useLiveLayout };
}
