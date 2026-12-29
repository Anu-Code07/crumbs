import type { BlockProps as PropsOf } from '@anuraghq/crumbs';
import type { Product } from './products';
import type { Block, BlockType } from './schema';

/** What blocks need from the app or dashboard around them. Blocks never import a router or storage. */
export type BlockHost = {
  products: Record<string, Product>;
  onNavigate(href: string): void;
  /** Resolves to whether the code reached the clipboard. */
  onCopyCode(code: string): Promise<boolean>;
};

export type BlockProps<T extends BlockType> = PropsOf<Extract<Block, { type: T }>, BlockHost>;
