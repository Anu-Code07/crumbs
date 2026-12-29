import { createCrumbs } from '@anuraghq/crumbs';
import { Banner } from './blocks/Banner';
import { Carousel } from './blocks/Carousel';
import { Countdown } from './blocks/Countdown';
import { Coupon } from './blocks/Coupon';
import { Grid, hasProducts } from './blocks/Grid';
import { Group } from './blocks/Group';
import { ButtonPiece, Heading, Paragraph, Picture } from './blocks/pieces';
import { ProductPiece } from './blocks/ProductPiece';
import { TextCard } from './blocks/TextCard';
import type { BlockHost } from './host';
import { findProduct } from './products';
import { schema } from './schema';
import { layout } from './theme';

/** Which component draws which name in the JSON. A missing one won't compile. */
export const { CrumbsProvider, ServerSlot, pickLayout, useLiveLayout } = createCrumbs(schema, {
  gap: layout.blockGap,
}).components<BlockHost>({
  banner: Banner,
  carousel: Carousel,
  grid: { component: Grid, isVisible: (block, host) => hasProducts(block, host.products) },
  coupon: Coupon,
  countdown: Countdown,
  text: TextCard,
  heading: Heading,
  paragraph: Paragraph,
  picture: Picture,
  button: ButtonPiece,
  product: {
    component: ProductPiece,
    isVisible: (block, host) => findProduct(host.products, block.productId) !== undefined,
  },
  group: Group,
});
