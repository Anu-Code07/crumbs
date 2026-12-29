import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { BlockBoundary } from './BlockBoundary';
import type { BaseBlock, Parser, ParseResult, CrumbsLayout } from './parser';

export type BlockDefinition<B extends BaseBlock, Host> = {
  Component: ComponentType<{ block: B; host: Host }>;
  /** Return false when the block would draw nothing. Defaults to always visible. */
  isVisible?(block: B, host: Host): boolean;
};

/** One entry per block type. Leaving one out fails the type check. */
export type BlockDefinitions<B extends BaseBlock, Host> = {
  [T in B['type']]: BlockDefinition<Extract<B, { type: T }>, Host>;
};

type Config<B extends BaseBlock, Theme extends string, Slot extends string, Host> = {
  parse: Parser<B, Theme, Slot>;
  blocks: BlockDefinitions<B, Host>;
  /** Space below each block. */
  gap: number;
};

const MOVE_MS = 400;
const glide = LinearTransition.duration(MOVE_MS).reduceMotion(ReduceMotion.System);
const appear = FadeIn.duration(MOVE_MS).reduceMotion(ReduceMotion.System);

/** Ties a parser to the components that draw its blocks. Call it once per app. */
export function createCrumbs<B extends BaseBlock, Theme extends string, Slot extends string, Host>({
  parse,
  blocks,
  gap,
}: Config<B, Theme, Slot, Host>) {
  type Layout = CrumbsLayout<B, Theme, Slot>;
  type OnBlockError = (blockId: string, error: Error) => void;
  type Value = { layout: Layout; host: Host; onBlockError: OnBlockError | undefined };

  const Context = createContext<Value | null>(null);

  // TypeScript can't link block.type to its own entry, so the cast lives here and nowhere else.
  const definitionOf = (block: B) =>
    blocks[block.type as B['type']] as unknown as BlockDefinition<B, Host>;
  const isVisible = (block: B, host: Host) => definitionOf(block).isVisible?.(block, host) ?? true;

  /** Runs outside the error boundary, so a crash counts as visible: drawing it then fails inside one. */
  const mayShow = (block: B, host: Host) => {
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
    if (!value) throw new Error('ServerSlot needs an CrumbsProvider above it');
    const { layout, host, onBlockError } = value;

    if (!layout.slots[name].some((block) => mayShow(block, host))) return fallback;
    return layout.slots[name].map((block) => (
      <Animated.View key={block.id} layout={glide} entering={appear}>
        <BlockBoundary block={block} onError={onBlockError}>
          <BlockView block={block} host={host} />
        </BlockBoundary>
      </Animated.View>
    ));
  }

  /** Owns the space below a block, so a hidden or failed block leaves no gap. */
  function BlockView({ block, host }: { block: B; host: Host }) {
    if (!isVisible(block, host)) return null;
    const { Component } = definitionOf(block);
    return (
      <View testID={`block-${block.id}`} style={{ marginBottom: gap }}>
        <Component block={block} host={host} />
      </View>
    );
  }

  /**
   * Takes the first layout that parses and would show something.
   * Pass them best first: live, then cached, then bundled.
   */
  function pickLayout(candidates: unknown[], host: Host): ParseResult<B, Theme, Slot> | null {
    for (const candidate of candidates) {
      const result = parse(candidate);
      if (!result) continue;
      const all = Object.values<B[]>(result.layout.slots).flat();
      if (all.some((block) => mayShow(block, host))) return result;
    }
    return null;
  }

  return { CrumbsProvider, ServerSlot, pickLayout };
}
