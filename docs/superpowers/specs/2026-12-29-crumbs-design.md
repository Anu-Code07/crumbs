# Crumbs: design

`CLAUDE.md` (rules, data model, build order) and `DESIGN.md` (visuals, motion) remain the source of truth. This document records only the decisions made on top of them.

## Intent
- A portfolio-quality server-driven dessert shop: publish from a web dashboard, phone changes in seconds, one-click rollback.
- Also a learning project. The developer comes from Flutter, so each step explains the pattern, its Flutter equivalent and the trade-off.

## Approaches considered
| Approach | Trade-off | Decision |
|---|---|---|
| Expo SDK 58, RN 0.88.2 | Latest stable Expo; one RN minor behind | **Picked by the developer** |
| Expo SDK 59 beta, RN 0.89.1 | Newest RN; beta libraries can break | Rejected |
| Bare RN 0.89.1 | Newest RN; drops the Expo setup the starter relies on | Rejected |

## Milestone 1 (build order steps 1 and 2)
Tested schema and theme, six blocks, `LayoutRenderer`, and the Home and Product screens running from bundled JSON on the iOS simulator.

Not in this milestone: dashboard, Supabase, rollout, EAS Update, TestFlight. The last four need the developer's accounts.

## Changes to the starter
1. **Countdown:** hours have two digits, but the sample sales are thousands of hours away. Above 99 hours, show days, hours and minutes. At zero, show 00 00 00.
2. **Skipped blocks:** `parseLayout` returns only a count. Return each skipped block's index, id (when readable) and reason, so it can be logged.
3. **Products:** prices never come from the layout, so products are bundled now and cached alongside layouts in step 4. A grid ignores product ids it can't resolve.

## Architecture boundaries
- `packages/blocks` is presentation plus contract. It does no fetching, navigation or storage. Hosts pass in products and callbacks, so the app and dashboard can share it.
- `apps/mobile` owns routing, data and device features.
- Each block sits in its own error boundary.

## Written by the developer
Three small pieces, each prepared with a signature and tests:
1. The skip policy in `parseLayout` (milestone 1)
2. The rollout hash (step 5)
3. The "don't yank the screen" rule (step 4)

## Testing
- Unit: unknown, malformed, duplicate and empty blocks; unknown theme; countdown formatting; price formatting.
- Component: every example layout renders; a throwing block doesn't take down its neighbours.
- On device: all three themes and the bite interaction, compared with `design/png`.
