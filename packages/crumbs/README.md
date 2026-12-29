<h1 align="center">Crumbs</h1>

<p align="center">
  <b>Server-driven UI for React Native.</b><br>
  Your screen is React. The server fills the gaps, with your components.
</p>

<p align="center">
  <img src="https://unpkg.com/@anuraghq/crumbs/demo.gif" width="720" alt="Publishing from a web dashboard changes the running app: a new theme, a card built from pieces, then a rollback">
</p>

- **Mix freely.** Put `<ServerSlot />` between your own components, as many as you like.
- **Matched by name.** `"type": "note"` in the JSON draws your `note` component, with its data checked and typed.
- **Build new UIs without a release.** Containers hold other blocks, so the server can combine pieces nobody has combined before.
- **Hard to break.** Unknown, broken and crashing blocks disappear on their own. The rest of the screen stays.
- **No generics to write.** Every type comes from your schema. Typos and missing components fail the type check.

## Install

```sh
npx expo install @anuraghq/crumbs zod react-native-reanimated react-native-worklets
```

Tested with React Native 0.88, React 19.3, Reanimated 4.7 and Zod 4.

## Quick start

**1. Describe what the server may send.** `id` and `type` are added for you.

```ts
// schema.ts
import { defineSchema } from '@anuraghq/crumbs/schema';
import { z } from 'zod';

export const schema = defineSchema({
  version: 1,
  themes: ['light', 'dark'],
  slots: ['top', 'bottom'],
  blocks: {
    title: { text: z.string() },
    product: { productId: z.string() },
  },
  containers: {
    row: { gap: z.enum(['small', 'large']) },
  },
});
```

**2. Match each name to a component.**

```tsx
// crumbs.tsx
import { createCrumbs } from '@anuraghq/crumbs';
import { Text, View } from 'react-native';
import { schema } from './schema';

type Host = { prices: Record<string, string> };

export const { CrumbsProvider, ServerSlot, pickLayout } = createCrumbs(schema, {
  gap: 16,
}).components<Host>({
  title: ({ block }) => <Text>{block.text}</Text>,
  product: ({ block, host }) => <Text>{host.prices[block.productId]}</Text>,
  row: ({ block, children }) => (
    <View style={{ flexDirection: 'row', gap: block.gap === 'small' ? 8 : 24 }}>{children}</View>
  ),
});
```

**3. Leave slots in your screen.**

```tsx
// Home.tsx
import { Text } from 'react-native';
import { CrumbsProvider, pickLayout, ServerSlot } from './crumbs';

const host = { prices: { ring: '₹120' } };

export function Home({ live, cached, bundled }: Record<'live' | 'cached' | 'bundled', unknown>) {
  const picked = pickLayout([live, cached, bundled], host);
  if (!picked) return null;
  return (
    <CrumbsProvider layout={picked.layout} host={host}>
      <ServerSlot name="top" />
      <Text>Your own React code</Text>
      <ServerSlot name="bottom" fallback={<Text>Nothing from the server</Text>} />
    </CrumbsProvider>
  );
}
```

**4. Send JSON.** Bring your own API; Crumbs never fetches.

```json
{
  "schemaVersion": 1,
  "theme": "light",
  "slots": {
    "top": [
      {
        "id": "offer",
        "type": "row",
        "gap": "small",
        "children": [
          { "id": "offer-title", "type": "title", "text": "Fresh today" },
          { "id": "offer-item", "type": "product", "productId": "ring" }
        ]
      }
    ]
  }
}
```

## When the server gets it wrong

| It sends | What happens |
|---|---|
| A block type this app doesn't know | Skipped and reported; the rest shows |
| A block with bad or missing fields | Skipped and reported, even deep inside a container |
| A block that crashes while drawing | Only that block disappears, and `onBlockError` tells you |
| More broken blocks than good ones | The layout is refused, and `pickLayout` tries the next one |
| A layout for a newer app | Refused, and `pickLayout` tries the next one |
| Nothing to show in a slot, or everything in it crashed | The slot shows its `fallback` |

## API

| | |
|---|---|
| `defineSchema({ version, themes, slots, blocks, containers })` | Returns `block`, a Zod schema for checking one block in an editor, and `parse(json)`, which gives `{ ok: true, layout, skipped }` or `{ ok: false, reason, skipped }`. Import it from `@anuraghq/crumbs/schema` to use it on a server: it has no React in it. |
| `createCrumbs(schema, { gap }).components<Host>({ ... })` | Returns `CrumbsProvider`, `ServerSlot` and `pickLayout`. |
| `{ component, isVisible }` | Use in place of a component when a block may have nothing to draw. |
| `pickLayout(candidates, host, onRefused?)` | The first usable layout as `{ layout, skipped, index }`, or `null`. `onRefused` hears why each earlier one was passed over. |
| `host` | Whatever your blocks need from the app: data, navigation, callbacks. Leave it out if they need nothing. |
| `onBlockError` | A `CrumbsProvider` prop, called with `{ blockId, blockType, error }`. |
| `MAX_DEPTH` | How deep blocks may nest: 10. |
| `BlockOf<typeof schema, 'title'>`, `LayoutOf<typeof schema>` | The types, when you need to name them. |

Raise `version` only when older apps would misread a new layout. Adding a block type is safe: older apps skip it.

## Good to know

- **Keep `layout` and `host` stable.** Use `useMemo` or state, not a new object on every render. A new one redraws every block and retries the ones that crashed.
- **Fetching and caching are yours.** Plan for retries, answers that arrive out of order, and starting offline.
- **Slots draw every block.** That suits a home screen, not an endless feed.
- **Avoid Zod transforms if you save parsed layouts.** The saved result has to pass the same schema again.
- `id`, `type` and `children` are reserved field names.

New blocks fade in and moved ones glide, unless Reduce Motion is on.

## When not to use it

Server-driven UI suits screens that change often, such as home, offers and campaigns. Keep checkout, forms and anything with complex state in React. And keep raw styles out of your schema: named choices like `"gap": "small"` stay on brand and can be restyled later.

## Licence

MIT
