import type { Block } from './schema';
import type { Product } from './products';

/** What blocks need from the app or dashboard around them. Blocks never import a router or storage. */
export type BlockHost = {
  products: Record<string, Product>;
  onNavigate(href: string): void;
  onCopyCode(code: string): void;
};

export type BlockProps<T extends Block['type']> = {
  block: Extract<Block, { type: T }>;
  host: BlockHost;
};
