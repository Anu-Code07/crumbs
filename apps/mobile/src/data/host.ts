import type { BlockHost } from '@crumbs/blocks';
import * as Clipboard from 'expo-clipboard';
import { openLink } from '../navigation';
import { productsById } from './products';

/** What this app gives the server-driven blocks: its products, its router, its clipboard. */
export const host: BlockHost = {
  products: productsById,
  onNavigate: openLink,
  onCopyCode: async (code) => {
    try {
      return await Clipboard.setStringAsync(code);
    } catch (error) {
      console.warn('Copy failed', error);
      return false;
    }
  },
};
