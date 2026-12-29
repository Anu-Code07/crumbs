import type { BlockProps as PropsOf } from '@anuraghq/crumbs';
import type { Product } from './products';
import type { Block, BlockType } from './schema';

/** What blocks need from the app or dashboard around them. Blocks never import a router or storage. */
export type BlockHost = {
  products: Record<string, Product>;
  /** The block's id lets the app count which one was used. */
  onNavigate(href: string, blockId: string): void;
  /** Resolves to whether the code reached the clipboard. */
  onCopyCode(code: string, blockId: string): Promise<boolean>;
};

export type BlockProps<T extends BlockType> = PropsOf<Extract<Block, { type: T }>, BlockHost>;
