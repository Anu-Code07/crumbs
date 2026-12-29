# Server-driven UI SDK with slots: design

The developer asked for React code and server-driven UI mixed on one screen, through slots, and left the remaining choices to the builder.

## Goal
Split the generic machinery out of Crumbs into `packages/sdui`. A screen is ordinary React code with named slots that the server fills.

## Approaches
| Approach | Trade-off | Decision |
|---|---|---|
| All slots of a screen in one document | One publish and one rollback; themes can't clash | **Chosen** |
| Each slot published separately | Teams can publish independently; themes can clash, rollback is harder | Rejected |
| Keep a whole-screen renderer | Simplest; React code and server blocks can't mix | Rejected |

## Format (still version 1: nothing has been published)
`{ "schemaVersion": 1, "theme": "diwali", "slots": { "top": [...], "bottom": [...] } }`
Block ids are unique across the whole document.

## Packages
- `packages/sdui`: `createParser` (pure, no React) and `createSdui` (provider, `ServerSlot`, `pickLayout`). Must not import from `@crumbs/blocks`.
- `packages/blocks`: Crumbs' schemas, themes and components, registered with the SDK. Also `HomeView`, so the app and dashboard preview share one Home.
- `apps/mobile`: routing, data, bag. Adds a "bag strip" between the slots, written in plain React.

## Rules
- A slot name the app doesn't know is skipped and reported, like an unknown block.
- `ServerSlot` shows its `fallback` when it has nothing visible.
- Slot and block names are typed: a typo or an unregistered block fails the type check.
- Usable means at least one good block, and no more broken (`invalid`) blocks than good ones. Unknown types and slots only mean the app is old, so they don't count.

## Added later the same day
- The developer asked for UIs composed by the server, so schemas gained `containers`. A bad child is skipped without losing its container.
- The API became `defineSchema` plus `createCrumbs(schema).components({ ... })`, so nobody writes generics by hand.
- Published as `@anuraghq/crumbs`.

## Not now
More than one server-driven screen.
