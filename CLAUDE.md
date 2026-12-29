# Crumbs: a server-driven dessert shop

A dessert shop app whose home screen is controlled from a web dashboard. Press Publish on the laptop and the phone changes within seconds, with no store release. Roll back in one click.

This is a portfolio project. The parts that matter most are the live publish, safe handling of unknown blocks, and one shared renderer. "Crumbs" is a working name; check availability before a public launch. It has three themes: everyday, Diwali and Christmas.

## Read first

- `DESIGN.md`: visual rules, blocks and motion
- `packages/blocks/schema.ts`: the layout contract, shared by app, dashboard and server
- `packages/blocks/theme.ts`: colours, type, spacing
- `design/png/*.png`: the visual target for each screen
- `design/screens/*.html`: the same screens as static HTML, for exact sizes and copy. Use them as reference, never port them line by line.

## Stack

- npm workspaces monorepo, TypeScript in strict mode
- `apps/mobile`: Expo, Expo Router, Reanimated
- `apps/dashboard`: Vite and React, with `react-native-web`, so the preview renders the real app components
- `packages/crumbs`: the generic server-driven UI SDK (published as `@anuraghq/crumbs`): `defineSchema`, `createCrumbs`, `CrumbsProvider`, `ServerSlot`, `useLiveLayout`, `pickLayout`. Knows nothing about Crumbs.
- `packages/blocks`: Crumbs' schema, theme, block components and `HomeView`, registered with the SDK. Imported by both apps.
- Supabase: Postgres, Realtime, auth and row-level security
- EAS Update for JavaScript updates

Use `npx expo install` for native packages so versions match the SDK. The developer has an iPhone and a Mac, so test on iOS and web.

## How it works

1. The dashboard edits a draft layout: a theme plus an ordered list of blocks for each named slot. Screens are React code; the server only fills the slots.
2. Publish writes a new row in `layout_versions`. Rows never change after that.
3. `releases` points to the live version, a rollout percentage and the version everyone else gets.
4. The app hears the change through Realtime, fetches the layout, validates it and renders it. Which side of a rollout it is on is decided on the phone (`apps/mobile/src/data/rollout.ts`).
5. Rollback points `releases` at an older version. It never edits or deletes one.

## Data model

- `layout_versions`: id, screen, number, layout (jsonb), created_by, created_at. Unique on (screen, number).
- `releases`: screen (primary key), version_id, fallback_version_id, rollout_percent, updated_at
- `products`: id, name, price_paise, sale_price_paise, art, category
- `events`: device_id, version_id, type (`view | tap | add_to_bag`), block_id, trial_version_id (the version on trial at the time, or null), created_at. One row per phone, version, type, block and trial, because results count phones. Written through `record_event` and read through `version_results`, never directly.

## Rules that must hold

1. **Never crash on server data.** Validate with `parseLayout`. Skip an unknown or invalid block, keep the rest and log it.
2. **Always show something.** Order of fallback: live layout, last good layout cached on the device, layout bundled in the app.
3. **A bad block can't break the screen.** Wrap each block in its own error boundary.
4. **Rollout is stable.** Hash device id plus version id into 0 to 99. The same phone always gets the same answer.
5. **JSON holds data only.** Never send code, expressions or styles. Links must be on an allowlist of in-app routes.
6. **Don't yank the screen.** If the user is scrolling or has an order open, apply the new layout when they return to the top or reopen the screen.
7. **Prices come from `products`**, never from the layout.
8. Anyone can read live layouts. Only dashboard admins can write, enforced with row-level security. The service-role key never reaches a client.
9. The dashboard preview must use the components in `packages/blocks`. Don't build a lookalike.

## Build order

Finish and check each step before starting the next.

1. Monorepo, fonts, theme, schema with tests
2. The six blocks and `HomeView`, then the app's Home and Product screens from bundled JSON
3. Dashboard with live preview, reorder, add, remove and theme switch, saved locally
4. Supabase: publish, Realtime, cache, rollback
5. Staged rollout, events and a simple results view per version
6. EAS Update: ship a new block type to the installed app, then publish a layout that uses it
7. TestFlight, a README with a demo video, and measured numbers: publish-to-phone time, cold start and scroll frame rate

## Done means

- Type checks and tests pass in every workspace
- Tests cover: unknown block, malformed block, empty layout, offline start, rollback, and rollout staying stable per device
- Works with VoiceOver, larger text and Reduce Motion
