# How Crumbs works, and why

Written for someone who knows Flutter. Each section says what the pattern is, where to find it, its Flutter equivalent, and what it costs.

## The path of one layout

```
JSON ──> parseLayout ──> Layout ──> LayoutRenderer ──> BlockBoundary ──> Banner, Grid, ...
(untrusted)  (checks once)  (trusted)   (switch on type)   (contains crashes)   (draw)
                                                                  ▲
                                             BlockHost: products, onNavigate, onCopyCode
```

## Server-driven UI
- **What:** the server sends which blocks to show and in what order. The app already contains the code for every block.
- **Where:** `packages/blocks/schema.ts` defines what a layout can say. `examples/*.json` are real layouts.
- **Flutter equivalent:** a `ListView` built from a list of sealed `HomeBlock` models parsed from an API.
- **Trade-off:** you can rearrange a screen without a release, but only with blocks the installed app knows. A new block type still needs an app update, and old apps must cope with it. That is why unknown blocks are skipped.

## One trust boundary
- **What:** server data is checked once, where it enters. After that, types can be trusted.
- **Where:** `parseLayout`. It returns the good blocks plus the reason each bad one was skipped.
- **Flutter equivalent:** a `fromJson` in the data layer that drops bad items instead of throwing, returning a pure domain entity.
- **Trade-off:** a mistake in a layout never crashes the app, but it can go unnoticed. So skips are reported and logged.

## Ports: `BlockHost`
- **What:** blocks receive what they need from outside. They never import the router, clipboard or storage.
- **Where:** `packages/blocks/host.ts`. The app's version is in `apps/mobile/app/(tabs)/index.tsx`.
- **Flutter equivalent:** an abstract class in the domain layer, implemented by the app and passed in through the constructor.
- **Trade-off:** a little more passing of props. In return, the dashboard can show the real blocks with a host that doesn't navigate, and tests need no router.

## An error boundary for each block
- **What:** if a block throws while rendering, only that block disappears.
- **Where:** `BlockBoundary.tsx`. React only supports this with a class component.
- **Flutter equivalent:** `ErrorWidget.builder`, but for one part of the tree.
- **Trade-off:** it catches rendering errors only. Errors in taps, timers and promises need their own handling.

## An exhaustive switch
- **What:** adding a block type to the schema fails the type check until `LayoutRenderer` draws it.
- **Where:** `block satisfies never` in `renderBlock`.
- **Flutter equivalent:** `switch` over a Dart 3 sealed class.
- **Trade-off:** none worth mentioning. It protects our code at compile time; `parseLayout` protects against the server at runtime.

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
