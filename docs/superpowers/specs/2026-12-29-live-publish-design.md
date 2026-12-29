# Live publish: design (build order step 4)

The developer asked for publishing to be real and handed over the account; the choices below are the builder's.

## Goal
Press Publish in the dashboard and an open phone changes within seconds. Roll back in one click. Offline still works.

## Approaches
| Approach | Trade-off | Decision |
|---|---|---|
| Realtime on `releases`, then fetch the layout | Small message, one fetch path for start, wake and change | **Chosen** |
| Send the whole layout over Realtime | One less request; two code paths and a message size limit | Rejected |
| Poll every few seconds | Simplest; slow, and wastes battery | Rejected |

## Server
- `layout_versions` rows never change: nobody is granted update or delete.
- `releases` holds one pointer per screen. Publish and rollback are database functions, so a version and its pointer can't get out of step.
- Anyone can read the live version only. Admins can read all. Only people in `admins` can publish; signing up alone gives nothing.
- Rollout percentages wait for step 5, and products stay bundled for now.

## App
- Start: cached layout, else bundled, immediately. Then ask the server.
- Ask again when a release changes, when Realtime reconnects, and when the app returns to the foreground: messages sent while the phone slept are lost.
- Only a layout that `pickLayout` accepts is shown and cached, so a bad publish can't replace a good cache.
- **Don't yank the screen:** a new layout waits while Home is scrolled down or another screen is open, and applies on return to the top.
- With no server configured the app runs on its bundled layout.

## Dashboard
- Email and password sign-in, then Publish, status and Versions with Roll back.
- Publishing asks nothing more: rollback is the safety net.
