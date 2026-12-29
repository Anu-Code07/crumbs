<h1 align="center">Crumbs</h1>

<p align="center">
  <b>Server-driven UI for React Native, and a dessert shop that runs on it.</b><br>
  Press Publish on the web, and the open app changes in under a second. No store release.
</p>

<p align="center"><img src="packages/crumbs/demo.gif" width="820" alt="Publishing from the dashboard changes the running app, then one click rolls it back"></p>

## What's here

| | |
|---|---|
| [`packages/crumbs`](packages/crumbs) | **The SDK**, `@anuraghq/crumbs`. Knows nothing about desserts. |
| [`packages/blocks`](packages/blocks) | The shop's schema, themes and components, registered with the SDK. |
| [`apps/mobile`](apps/mobile) | **The shop.** Expo and React Native, mixing its own code with server slots. |
| [`apps/dashboard`](apps/dashboard) | **The editor.** Build a layout, preview the real components, publish to a share of phones, compare results, roll back. |
| [`supabase`](supabase) | Tables, access rules, and tests for both. |

## How it works

```mermaid
flowchart LR
  D[Dashboard] -->|publish_layout| V[(layout_versions<br/>never edited)]
  V --> R[(releases<br/>points to the live one)]
  R -->|Realtime: something changed| A[App]
  A -->|fetch| V
  A --> P{parse}
  P -->|good| S[ServerSlots]
  P -->|unusable| C[Cached, then bundled]
```

A block travels from JSON to screen like this:

1. **Parse.** `schema.parse` checks everything once, at the edge. Bad blocks are dropped with a reason and a path.
2. **Pick.** The first usable layout wins: live, then cached, then bundled with the app.
3. **Match.** `"type": "banner"` finds the `banner` component. Containers draw their children first.
4. **Guard.** Each block has its own error boundary, so a crash costs one block, not the screen.

## Decisions worth knowing

| Decision | Why | What it costs |
|---|---|---|
| Slots in React screens, not whole screens from JSON | Complex state stays in code, with types and tests | A new slot needs an app release |
| One document for all of a screen's slots | One publish, one rollback, themes can't clash | Teams can't publish slots separately |
| Named choices, never raw styles | Always on brand, readable in every theme | Less freedom for editors |
| Realtime says *that* something changed, not *what* | One fetch path for start, wake and change | One extra request |
| A new layout waits until Home is at the top | Nothing moves under someone's finger | It can arrive a little later |
| Publishing says which version it expects to replace | Two editors can't overwrite each other unseen | The second one has to look, then publish again |
| Each phone decides its own side of a rollout, from a hash of its random id and the version | The same phone always gets the same answer, and widening only adds phones | The server can't pick a phone by hand |
| Events are kept once per phone, version and rollout | Results compare phones, not taps, and sending twice is harmless | No tap counts, and events made offline are lost |
| Prices come from the app's data, not the layout | A layout can't show a wrong price | A layout can only name products |

Longer notes, with Flutter comparisons: [docs/LEARNING.md](docs/LEARNING.md). To add a block of your own in three edits: [docs/ADD-A-BLOCK.md](docs/ADD-A-BLOCK.md).

## Run it

```sh
npm install
npm run mobile      # the shop, on its bundled layouts
npm run dashboard   # the editor
npm test && npm run typecheck
```

That's enough to edit and preview. To publish, create a Supabase project, run [`supabase/migrations`](supabase/migrations), add yourself to `admins`, and fill in both `.env` files from their `.env.example`.

## Not done yet

Products from the server, over-the-air code updates, and store builds. Tested on the iOS simulator and in Chrome; not yet on Android or a physical phone.

## Licence

MIT
