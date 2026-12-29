# Developer-friendly SDK: design (0.2.0)

## Goal
Another developer can try Crumbs in minutes, follow live layouts without writing the hard part, see at once what is wrong with a layout, and add a block in three places.

## Approaches
| Approach | Trade-off | Decision |
|---|---|---|
| Grow the current API: a live hook, clearer errors, a form read from the schema | Existing code keeps working; the SDK gets a little larger | **Chosen** |
| One file per block, holding schema and component | Fewest edits; a server reading the schema would have to load React | Rejected |
| Generate components and forms from a config file | Little typing; a build step to learn and debug | Rejected |

## Rules
- Nothing written for 0.1.0 has to change. Every addition is optional.
- `useLiveLayout` comes from `createCrumbs(...).components(...)`, so it is typed by the schema. The SDK still never talks to a server: the app passes `fetchLive`, and optionally `onChange` and a cache.
- Every skipped block carries a `message` that names the block, where it is and what is wrong.
- `showProblems` draws those messages on screen. It is off unless asked for, and meant for `__DEV__`.
- The dashboard form comes from the schema. Labels and examples sit in `.meta()`; without them the field name is used.

## Left out
Rollout stays in the app: how phones are picked is a product decision. No publishing to npm as part of this work.
