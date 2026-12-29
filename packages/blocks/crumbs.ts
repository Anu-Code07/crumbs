import { createCrumbs } from '@anuraghq/crumbs';
import { Banner } from './blocks/Banner';
import { Carousel } from './blocks/Carousel';
import { Countdown } from './blocks/Countdown';
import { Coupon } from './blocks/Coupon';
import { Grid, hasProducts } from './blocks/Grid';
import { TextCard } from './blocks/TextCard';
import type { BlockHost } from './host';
import { parseLayout, type Block, type SlotName, type ThemeName } from './schema';
import { layout } from './theme';

/** Crumbs' blocks, registered with the SDK. A type in schema.ts without an entry here won't compile. */
export const { CrumbsProvider, ServerSlot, pickLayout } = createCrumbs<
  Block,
  ThemeName,
  SlotName,
  BlockHost
>({
  parse: parseLayout,
  gap: layout.blockGap,
  blocks: {
    banner: { Component: Banner },
    carousel: { Component: Carousel },
    grid: {
      Component: Grid,
      isVisible: (block, host) => hasProducts(block, host.products),
    },
    coupon: { Component: Coupon },
    countdown: { Component: Countdown },
    text: { Component: TextCard },
  },
});
