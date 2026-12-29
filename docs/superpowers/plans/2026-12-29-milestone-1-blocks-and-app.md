# Crumbs Milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Home and Product screens running on the iOS simulator, rendered from bundled layout JSON through a tested, shared block package.

**Architecture:** `packages/blocks` holds the contract (`parseLayout`), the theme and pure presentation components. `apps/mobile` supplies products and callbacks and owns routing. Nothing in `packages/blocks` imports Expo Router, storage or network code.

**Tech Stack:** Expo SDK 58, React Native 0.88.2, React 19.3.0, TypeScript ~6.0.3 (strict), Expo Router, Reanimated 4.7.1, react-native-svg 15.16.0, Zod 4, jest-expo 58 with React Native Testing Library 14.

**Spec:** `docs/superpowers/specs/2026-12-29-crumbs-design.md`, plus `CLAUDE.md` and `DESIGN.md`

## Global Constraints

- Install native packages with `npx expo install`, never a hand-picked version.
- Never crash on server data: skip a bad block, keep the rest, log it.
- JSON holds data only: no code, expressions or styles.
- Prices come from products, never from the layout.
- Blocks read colours from the theme. Colours inside dessert art are the exception.
- Blocks fill the screen width minus 40 and sit 16 apart. No shadows, no gradients.
- Touch targets are at least 44. With Reduce Motion on, show the final state straight away.
- Copy art paths, sizes and text from `design/screens/*.html`. Render only the art needed.
- Stage files by explicit path only; a hook on this machine enforces it.

## Decisions for review

- **ScrollView, not FlashList, for Home.** A layout is a short list of different blocks, so recycling gains little, and blocks must glide between positions with Reanimated. `CLAUDE.md` lists FlashList; it is not installed in this milestone.
- **Motion:** this milestone has block transitions, a background cross-fade and the bite. Garland sway, snowfall and the full colour cross-fade land with live publish (step 4).
- **Extra screens:** Saved and Orders are simple empty states. Category and sale links open one shared list screen, because banner links must go somewhere.
- **Bag:** a count held in memory. No checkout.
- **Theme switch:** in development builds only, long-press the Crumbs title to cycle the three layouts.

## Review Focus

1. Largest text size: banner, coupon and tab labels stay readable and nothing is clipped (Tasks 3 and 5).
2. The countdown reaches zero while on screen: it stops at 00 00 00 and never goes negative (Tasks 2 and 3).
3. A grid whose product ids are all unknown renders nothing; an odd count leaves the last card half width (Task 3).
4. Rapid taps on "Take a bite" never go past three bites (Task 6).
5. A link to a product that doesn't exist shows "We can't find that dessert" with a way back (Task 6).

## File map

```
package.json, tsconfig.base.json
packages/blocks/
  schema.ts  theme.ts  examples/        (existing)
  products.ts  countdown.ts  index.ts
  ThemeContext.tsx  LayoutRenderer.tsx  BlockBoundary.tsx
  blocks/  Banner Carousel Grid Coupon Countdown TextCard  (.tsx)
  art/     Doughnut Laddoos Gingerbread Eclair KajuKatli PlumCake CategoryIcon index  (.tsx)
  __tests__/
apps/mobile/
  app/_layout.tsx
  app/(tabs)/_layout.tsx  index.tsx  saved.tsx  orders.tsx
  app/product/[id].tsx  app/category/[slug].tsx  app/sale/[slug].tsx
  src/data/bundled.ts  src/bag/BagContext.tsx
  src/components/  TabBar Header ProductList BiteableDoughnut  (.tsx)
  src/__tests__/
```

---

### Task 1: Monorepo and contract

**Files:** Create root `package.json` (workspaces `apps/*`, `packages/*`; scripts `typecheck` and `test` run in every workspace), `tsconfig.base.json`, `apps/mobile` from `create-expo-app` pinned to SDK 58, `packages/blocks/package.json` (name `@crumbs/blocks`), `packages/blocks/index.ts`. Modify `packages/blocks/schema.ts`. Test: `packages/blocks/__tests__/schema.test.ts`.

**Interfaces, produces:**
```ts
type SkipReason = 'unknown-type' | 'invalid' | 'duplicate-id';
type SkippedBlock = { index: number; id?: string; reason: SkipReason };
type ParseResult = { layout: Layout; skipped: SkippedBlock[] };
function parseLayout(input: unknown): ParseResult | null;
function isUsable(kept: Block[], skipped: SkippedBlock[]): boolean;
```

- [ ] **Step 1:** Scaffold the workspaces. React, React Native and Reanimated are peer dependencies of `@crumbs/blocks`, so only one copy is installed. Run `npx expo-doctor` in `apps/mobile`; expect no failures.
- [ ] **Step 2: Write failing tests**, with these assertions:
  - each example JSON parses with `skipped` equal to `[]`
  - `{id:'x', type:'video'}` beside a valid text block gives `[{index:0, id:'x', reason:'unknown-type'}]` and keeps the text block
  - a banner without `cta` gives reason `invalid`; `null` as a block gives `{index, reason:'invalid'}` with no id
  - a repeated id keeps the first and gives `duplicate-id`
  - `blocks: []`, `null`, `"nope"` and all-bad blocks return `null`
  - theme `'holi'` falls back to `'everyday'`
  - `href: 'https://evil.example'` and `href: '/admin'` are invalid
- [ ] **Step 3:** Run `npm test -w @crumbs/blocks`; expect the `skipped` assertions to fail.
- [ ] **Step 4:** Implement. `isUsable` ships as `kept.length > 0`, with a comment marking it for the developer.
- [ ] **Step 5:** Run tests and `npm run typecheck`; expect a pass. Commit.
- [ ] **Step 6 (developer):** Decide `isUsable`. If 9 of 10 blocks are skipped, is a one-block home better than the last good layout? The developer adds one test for the choice. The default stays until then and blocks nothing.

### Task 2: Products and countdown logic

**Files:** Create `packages/blocks/products.ts`, `packages/blocks/countdown.ts`. Tests: `products.test.ts`, `countdown.test.ts`.

**Interfaces, produces:**
```ts
type ArtName = 'doughnut' | 'eclair' | 'laddoos' | 'kaju-katli' | 'gingerbread' | 'plum-cake';
type Product = { id: string; name: string; pricePaise: number; salePricePaise: number | null; art: ArtName; category: string };
const bundledProducts: Product[];
function formatPrice(paise: number): string;
type CountdownParts = { tiles: [string, string, string]; label: string; done: boolean };
function countdownParts(endsAt: string, now: number): CountdownParts;
```

| id | name | price | sale | art | category |
|---|---|---|---|---|---|
| strawberry-ring | Strawberry ring | 12000 | none | doughnut | doughnuts |
| pista-eclair | Pista éclair | 16000 | none | eclair | cakes |
| besan-laddoo | Besan laddoo | 56000 | 39200 | laddoos | boxes |
| kaju-katli | Kaju katli | 70000 | 49000 | kaju-katli | boxes |
| gingerbread-pal | Gingerbread pal | 24000 | 19200 | gingerbread | cookies |
| plum-cake | Plum cake | 65000 | 52000 | plum-cake | cakes |

- [ ] **Step 1: Write failing tests:**
  - `formatPrice(12000)` is `₹120`, `formatPrice(120000)` is `₹1,200`, `formatPrice(12050)` is `₹120.50`
  - every product id used in the examples exists in `bundledProducts`
  - 8h 42m 15s left gives `['08','42','15']`, label `8 hours 42 minutes 15 seconds`
  - 99h 59m 59s gives `['99','59','59']`; 100h gives `['4d','04h','00m']`, label `4 days 4 hours 0 minutes`
  - zero and past dates give `['00','00','00']` with `done: true`
- [ ] **Step 2:** Run; expect module-not-found failures.
- [ ] **Step 3:** Implement as pure functions. `now` is a parameter, so tests need no fake clock. Group digits by hand (Indian grouping), so output does not depend on the engine's `Intl` support.
- [ ] **Step 4:** Run; expect a pass. Commit.

### Task 3: Art and the six blocks

**Files:** Create `ThemeContext.tsx`, `art/*`, `blocks/*`. Test: `blocks.test.tsx`.

**Interfaces, produces:**
```ts
type BlockHost = {
  products: Record<string, Product>;
  onNavigate(href: string): void;
  onCopyCode(code: string): void;
};
function ThemeProvider(p: { name: ThemeName; children: ReactNode }): ReactElement;
function useTheme(): Theme;
function DessertArt(p: { name: ArtName; stage: string; label?: string }): ReactElement; // no label: hidden from VoiceOver
// each block: (p: { block: Extract<Block, {type: T}>; host: BlockHost }) => ReactElement | null
```
`stage` fills the doughnut hole, which must match whatever is behind it.

- [ ] **Step 1: Write failing tests:**
  - banner: pressing "Shop doughnuts" calls `onNavigate('/category/doughnuts')`
  - carousel: pressing "Cakes" calls `onNavigate('/category/cakes')`
  - grid: shows `₹392` and struck-through `₹560`; pressing a card calls `onNavigate('/product/besan-laddoo')`
  - grid: all ids unknown renders nothing; three products give the third card the same width style as the first
  - coupon: pressing the code calls `onCopyCode('ROSHNI')` and shows "Copied"
  - countdown: the accessibility label does not change on each tick; it stops ticking at zero and on unmount
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement from the reference HTML. Use minimum heights (banner 248, coupon 84, countdown 64), not fixed ones, so large text can grow.
- [ ] **Step 4:** Run tests and type check; expect a pass. Commit.

### Task 4: LayoutRenderer

**Files:** Create `BlockBoundary.tsx`, `LayoutRenderer.tsx`. Test: `LayoutRenderer.test.tsx`.

**Interfaces, produces:**
```ts
function LayoutRenderer(p: {
  layout: Layout; host: BlockHost; header?: ReactNode;
  onBlockError?(blockId: string, error: Error): void;
}): ReactElement;
```

- [ ] **Step 1: Write failing tests:** each example layout renders every block in order; when one block throws, its neighbours still render and `onBlockError` gets its id; a new layout with the same block id clears the earlier error.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement with an exhaustive `switch` on `block.type`, so a new schema type fails the type check until it is rendered. Key each block by `id`. Wrap it in `Animated.View` with `LinearTransition` and `FadeIn`, both honouring Reduce Motion. Cross-fade the background in 400 ms. Bottom padding is 110.
- [ ] **Step 4:** Run; expect a pass. Commit.

### Task 5: Home screen

**Files:** Create the `apps/mobile` files in the file map except Product and `BiteableDoughnut`. Test: `src/__tests__/home.test.tsx`.

**Interfaces, produces:**
```ts
function getBundledLayout(name: ThemeName): Layout; // logs skipped blocks; throws only if our own bundled file is broken
function useBag(): { count: number; add(productId: string): void };
```

- [ ] **Step 1: Write failing tests:** Home shows "Doughnuts before noon"; the bag label reads "Bag, 0 items", then "Bag, 1 item" after `add`; the badge is hidden at zero; `/category/cakes` lists Pista éclair and Plum cake; an empty category shows "Nothing here yet".
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement. Load Rethink Sans 500, 700 and 800 under the names in `theme.ts`, holding the splash screen until fonts load or fail. The sale screen is titled "On sale" and lists products with a sale price.
- [ ] **Step 4:** Run tests and type check; expect a pass.
- [ ] **Step 5:** Run on the iPhone 17e simulator. Compare all three themes with `design/png`, then repeat at the largest text size. Commit.

### Task 6: Product screen and the bite

**Files:** Create `app/product/[id].tsx`, `src/components/BiteableDoughnut.tsx`. Test: `src/__tests__/product.test.tsx`.

**Interfaces, produces:**
```ts
type Flavour = 'strawberry' | 'pista' | 'chocolate'; // icing #FF7FB0, #8CCB6A, #6B3524
function nextBites(bites: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3; // 3 wraps to 0
```

- [ ] **Step 1: Write failing tests:** three presses change the button to "Fresh one", and a fourth resets it; the art label reads "Strawberry doughnut, 2 of 3 bites taken" after two; choosing Pista changes the title to "Pista ring"; "Add to bag" raises the bag count; an unknown id shows "We can't find that dessert" and "Back to shop"; products other than the doughnut show no bite button or flavours.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement. Bite circles and crumbs come from `6-product-bitten.html`. Each bite squashes the doughnut slightly and fires one medium haptic. Reduce Motion skips straight to the result.
- [ ] **Step 4:** Run all tests and type checks; expect a pass.
- [ ] **Step 5:** On the simulator, check the bite, flavours and add to bag against `design/png/5` and `6`. Commit.

### Task 7: Learning notes

**Files:** Create `docs/LEARNING.md`.

- [ ] **Step 1:** For each pattern used (server-driven UI, trust boundary, ports via `BlockHost`, error boundaries, exhaustive switch, workspaces), write what it is, where it lives in this repo, the Flutter equivalent, and the trade-off. Commit.
