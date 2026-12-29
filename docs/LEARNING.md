# How Crumbs works, and why

Written for someone who knows Flutter. Each section says what the pattern is, where to find it, its Flutter equivalent, and what it costs.

## The path of one layout

```
JSON ──> schema.parse ──> Layout ──> CrumbsProvider ──> ServerSlot ──> BlockBoundary ──> Banner, Grid, ...
(untrusted) (checks once) (trusted)  (shares it)     (picks blocks)  (contains crashes)  (draw)
```

## The SDK and the app
- **What:** `packages/crumbs` is a reusable SDK. `packages/blocks` registers Crumbs' own blocks with it. `apps/mobile` is the app.
- **Where:** `createCrumbs(schema).components({ ... })` in `packages/blocks/crumbs.ts` is the only place they meet.
- **Flutter equivalent:** a pure Dart package with a widget registry, and an app that registers its widgets at start-up.
- **Trade-off:** a registry is less direct than importing a component. In return the SDK can be tested with made-up blocks and reused in another app.

## Slots: React code and server blocks on one screen
- **What:** a screen is ordinary React. `<ServerSlot name="top" />` marks a place the server may fill.
- **Where:** `packages/blocks/HomeView.tsx`. The bag strip between the slots is plain React.
- **Flutter equivalent:** a `ServerSlot(name: 'top')` widget among the other children of a `Column`.
- **Trade-off:** the app decides *where* server content can go, and the server decides *what* goes there. A new slot needs an app release.
- **Why publish all slots together:** one theme, one version, one rollback. Publishing slots separately could put a Diwali banner above a Christmas grid.

## Pieces: UIs that no release contains
- **What:** a `group` holds other blocks, so the server can combine headings, pictures, buttons and live products into something new.
- **Where:** `containers` in `packages/blocks/schema.ts`; `Group.tsx` and `pieces.tsx` draw them.
- **Flutter equivalent:** building a widget tree from JSON, where each `type` maps to a widget builder.
- **Trade-off:** more freedom means more ways to make something ugly. Groups offer named backgrounds instead of colours, and `Surface.tsx` keeps text readable on each one.

## Staged rollout: the same phone, the same answer
- **What:** a new layout goes to 10% of phones first. Each phone hashes its random id with the version into a number from 0 to 99, and takes the new layout when that number is below the percentage.
- **Where:** `bucketOf` and `versionsFor` in `apps/mobile/src/data/rollout.ts`.
- **Flutter equivalent:** what Firebase Remote Config does for a percentage condition, in about ten lines of Dart.
- **Why not random:** `Math.random() < 0.1` on every start would flip people between two Home screens. A hash never changes its mind, and going from 10% to 50% keeps everyone who already had it.
- **Why the version is in the hash:** without it, the same unlucky 10% would test every release.
- **Trade-off:** with few phones, 10% can mean none, and small differences in results mean nothing. The dashboard doesn't test for significance.

## Following the live layout
- **What:** the app shows the cached layout at once, then asks the server, then listens for changes.
- **Where:** `packages/crumbs/live.ts`. It knows a `LayoutSource`, not Supabase, which is why it could move from the app into the SDK unchanged. The app's source is in `apps/mobile/src/data/supabase.ts`.
- **Flutter equivalent:** a repository interface with a `Stream`, injected into a Cubit.
- **Trade-off:** Realtime only says that something changed, so there is one extra request. In return, starting, waking and changing all use the same path.
- **The bug to know about:** answers can arrive out of order. Each request gets a number, and an answer is dropped only when a newer one has already arrived. Dropping it as soon as a newer request *starts* loses good data if that newer request then fails.

## Server-driven UI
- **What:** the server sends which blocks to show and in what order. The app already contains the code for every block.
- **Where:** `packages/blocks/schema.ts` defines what a layout can say. `examples/*.json` are real layouts.
- **Flutter equivalent:** a `ListView` built from a list of sealed `HomeBlock` models parsed from an API.
- **Trade-off:** you can rearrange a screen without a release, but only with blocks the installed app knows. A new block type still needs an app update, and old apps must cope with it. That is why unknown blocks are skipped.

## One trust boundary
- **What:** server data is checked once, where it enters. After that, types can be trusted.
- **Where:** `defineSchema` in `packages/crumbs/schema.ts`. It returns the good blocks plus the reason each bad one was skipped.
- **Flutter equivalent:** a `fromJson` in the data layer that drops bad items instead of throwing, returning a pure domain entity.
- **Trade-off:** a mistake in a layout never crashes the app, but it can go unnoticed. So every skip carries a message, and development builds draw it on screen.

## Ports: `BlockHost`
- **What:** blocks receive what they need from outside. They never import the router, clipboard or storage.
- **Where:** `packages/blocks/host.ts`. The app's version is in `apps/mobile/src/data/host.ts`.
- **Flutter equivalent:** an abstract class in the domain layer, implemented by the app and passed in through the constructor.
- **Trade-off:** a little more passing of props. In return, the dashboard can show the real blocks with a host that doesn't navigate, and tests need no router.

## An error boundary for each block
- **What:** if a block throws while rendering, only that block disappears.
- **Where:** `packages/crumbs/BlockBoundary.tsx`. React only supports this with a class component.
- **Flutter equivalent:** `ErrorWidget.builder`, but for one part of the tree.
- **Trade-off:** it catches rendering errors only. Errors in taps, timers and promises need their own handling.

## An exhaustive registry
- **What:** adding a block type to the schema fails the type check until a component is registered for it. A mistyped slot name fails too.
- **Where:** `BlockDefinitions` in `packages/crumbs/createCrumbs.tsx`, a type with one required entry per block type.
- **Flutter equivalent:** `switch` over a Dart 3 sealed class.
- **Trade-off:** the SDK needs one type cast inside, so that every app using it needs none.

## One schema, three uses
- **What:** the schema checks the JSON, gives the components their types, and tells the dashboard what form to draw.
- **Where:** `.meta()` in `packages/blocks/schema.ts`, read by `readField` in `apps/dashboard/src/blockCatalog.ts`.
- **Flutter equivalent:** what `json_serializable` and a form builder would each generate, but read at runtime with no build step.
- **Trade-off:** the contract now holds a few words meant for editors. In return, a new block can't be missing from the dashboard.

## Theme through context
- **What:** a theme is data. Blocks ask for `theme.hero`, never for a colour.
- **Where:** `theme.ts`, `ThemeContext.tsx`.
- **Flutter equivalent:** `Theme.of(context)` with a `ThemeExtension`.
- **Trade-off:** every component that reads the theme re-renders when it changes. That's fine for a theme, but wrong for something that changes every second. The countdown therefore keeps its own state.

## Workspaces
- **What:** several packages in one repo. `@crumbs/blocks` is used directly from source.
- **Where:** `workspaces` in the root `package.json`.
- **Flutter equivalent:** path dependencies, or a Melos workspace.
- **Trade-off:** pub allows one version of each package, but npm will install two. Two copies of React or Reanimated break the app, so `@crumbs/blocks` lists them as peer dependencies with exact versions.

## What the tests can't see
Jest runs without layout or native drawing. Two bugs passed every test and only showed on the simulator:
- The coupon stretched to several times its height, because an SVG with `height="100%"` set its parent's size.
- Desserts vanished after a theme switch, because a reused SVG group kept its old `transform`.

Unit tests prove logic. Only running the app proves the screen.

## Interview questions this project answers
- What happens when the server sends a block the app doesn't know?
- Why check data once at the edge instead of in every component?
- Why isn't the dashboard preview a copy of the app's components?
- Why can't server-driven UI fully replace app releases?
