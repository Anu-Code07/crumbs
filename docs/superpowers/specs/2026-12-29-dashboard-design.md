# Dashboard: design (build order step 3)

The developer left the choices to the builder. This covers editing and saving locally; publishing is step 4.

## Goal
Change Home without touching code: reorder, add, remove and edit blocks, move them between slots, switch theme, and see the real components react at once.

## Approaches
| Approach | Trade-off | Decision |
|---|---|---|
| Vite, React DOM for the controls, `react-native-web` for the preview | Real form controls and accessibility; the preview is the shipped code | **Chosen** |
| Build the dashboard in Expo too | One toolchain; forms and drag are weaker on the web | Rejected |
| Preview in an iframe of the exported app | Exact, including tabs; slower and needs messaging between frames | Rejected |

## Rules
- **The draft is always valid.** A field that breaks the schema shows its error beside it and stays out of the draft, so whatever is on screen could be published.
- One pure reducer owns every change, with undo. Typing in one block is one undo step.
- Home always keeps at least one block: an empty layout is one the app would refuse.
- Slots are one continuous list for the arrow buttons: up from the first block in `bottom` goes to the end of `top`. Dragging works too.
- The saved draft is read back through `parseLayout`, like any other untrusted data.
- Links are chosen from a list, never typed.

## Left out until it works
Publish, "Who sees it" and Versions (steps 4 and 5). The tab bar is app navigation, not part of Home, so it isn't previewed.
