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

## Try it in one file

Paste this over `App.tsx` in a new Expo app. No server needed.

```tsx
import { createCrumbs, defineSchema, type LayoutSource } from '@anuraghq/crumbs';
import { ScrollView, Text } from 'react-native';
import { z } from 'zod';

// 1. What the server may send. "id" and "type" are added for you.
const schema = defineSchema({
  version: 1,
  themes: ['light'],
  slots: ['top'],
  blocks: { title: { text: z.string().max(40) } },
});

// 2. Which component draws each block.
const { CrumbsProvider, ServerSlot, useLiveLayout } = createCrumbs(schema).components({
  title: ({ block }) => <Text style={{ fontSize: 28 }}>{block.text}</Text>,
});

// 3. The layout shipped with the app, for a first start without a network.
const layoutSaying = (text: string) => ({
  schemaVersion: 1,
  theme: 'light',
  slots: { top: [{ id: 'hello', type: 'title', text }] },
});

// 4. Your server. This one is pretend: swap the body for a fetch() to your own API.
const source: LayoutSource = {
  fetchLive: async () => [{ versionId: '1', layout: layoutSaying('Hello from the server') }],
};

export default function App() {
  const { layout, skipped } = useLiveLayout({ source, bundled: layoutSaying('Hello, offline') });
  return (
    <CrumbsProvider layout={layout} skipped={skipped} showProblems={__DEV__}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 80 }}>
        <ServerSlot name="top" />
        <Text>Your own React code</Text>
      </ScrollView>
    </CrumbsProvider>
  );
}
```

To see what happens when a server gets it wrong, make "Hello from the server" longer than 40 characters. The app keeps its bundled layout, and the console says why.

## In a real app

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

export const { CrumbsProvider, ServerSlot, useLiveLayout } = createCrumbs(schema, {
  gap: 16,
}).components<Host>({
  title: ({ block }) => <Text>{block.text}</Text>,
  product: ({ block, host }) => <Text>{host.prices[block.productId]}</Text>,
  row: ({ block, children }) => (
    <View style={{ flexDirection: 'row', gap: block.gap === 'small' ? 8 : 24 }}>{children}</View>
  ),
});
```

**3. Say where layouts come from.** Crumbs handles retries, caching, late answers and waking up; you only fetch.

```ts
// live.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LayoutCache, LayoutSource } from '@anuraghq/crumbs';

export const source: LayoutSource = {
  fetchLive: async () => {
    const response = await fetch('https://your.api/layouts/home');
    if (!response.ok) throw new Error(`Layout request failed: ${response.status}`);
    const { id, layout } = await response.json();
    return [{ versionId: id, layout }];
  },
  // Optional: call listener() when a push or socket message says something changed.
  // onChange: (listener) => { ...; return () => stopListening(); },
};

export const cache: LayoutCache = {
  read: () => AsyncStorage.getItem('home-layout'),
  write: (raw) => AsyncStorage.setItem('home-layout', raw),
};
```

**4. Leave slots in your screen.**

```tsx
// Home.tsx
import { Text } from 'react-native';
import bundled from './home.json';
import { CrumbsProvider, ServerSlot, useLiveLayout } from './crumbs';
import { cache, source } from './live';

const host = { prices: { ring: '₹120' } };

export function Home() {
  const { layout, skipped } = useLiveLayout({ source, cache, bundled, host });
  return (
    <CrumbsProvider layout={layout} host={host} skipped={skipped} showProblems={__DEV__}>
      <ServerSlot name="top" />
      <Text>Your own React code</Text>
      <ServerSlot name="bottom" fallback={<Text>Nothing from the server</Text>} />
    </CrumbsProvider>
  );
}
```

**5. Send JSON.** Any API will do. Put one like this in `home.json` too.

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

## See what's wrong

With `showProblems`, a skipped or crashed block leaves a note where it would have been. The console gets the same words:

```
title "hello" at top[0]: text: Too big: expected string to have <=40 characters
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
| `defineSchema({ version, themes, slots, blocks, containers })` | Returns `block`, a Zod schema for checking one block in an editor, `fields`, the fields of each block for building its form, and `parse(json)`, which gives `{ ok: true, layout, skipped }` or `{ ok: false, reason, skipped }`. Import it from `@anuraghq/crumbs/schema` to use it on a server: it has no React in it. |
| `createCrumbs(schema, { gap }).components<Host>({ ... })` | Returns `CrumbsProvider`, `ServerSlot`, `useLiveLayout` and `pickLayout`. |
| `useLiveLayout({ source, cache?, bundled, host, onWarning? })` | Shows cached, then live, and follows changes. Gives `{ layout, skipped, versionId, trialId, setSettled, preview }`. |
| `setSettled(false)` | Holds a new layout back, for example while someone has scrolled down. `true` lets it in. |
| `source.fetchLive()` | The versions this phone may show, best first: if the app can't read one, the next is tried. |
| `showProblems`, `skipped` | `CrumbsProvider` props that draw what went wrong. For development. |
| `{ component, isVisible }` | Use in place of a component when a block may have nothing to draw. |
| `pickLayout(candidates, host, onRefused?)` | The first usable layout as `{ layout, skipped, index }`, or `null`. `onRefused` hears why each earlier one was passed over. |
| `host` | Whatever your blocks need from the app: data, navigation, callbacks. Leave it out if they need nothing. |
| `onBlockError` | A `CrumbsProvider` prop, called with `{ blockId, blockType, error }`. |
| `MAX_DEPTH` | How deep blocks may nest: 10. |
| `BlockOf<typeof schema, 'title'>`, `LayoutOf<typeof schema>` | The types, when you need to name them. |

Raise `version` only when older apps would misread a new layout. Adding a block type is safe: older apps skip it.

## Good to know

- **Keep `layout` and `host` stable.** Use `useMemo` or state, not a new object on every render. A new one redraws every block and retries the ones that crashed.
- **Create `source` and `cache` outside your component.** A new one starts the fetching again. `host` and `onWarning` may change freely.
- **Need full control?** Skip `useLiveLayout` and give `pickLayout` your own live, cached and bundled JSON.
- **Slots draw every block.** That suits a home screen, not an endless feed.
- **Avoid Zod transforms if you save parsed layouts.** The saved result has to pass the same schema again.
- `id`, `type` and `children` are reserved field names.

New blocks fade in and moved ones glide, unless Reduce Motion is on.

## When not to use it

Server-driven UI suits screens that change often, such as home, offers and campaigns. Keep checkout, forms and anything with complex state in React. And keep raw styles out of your schema: named choices like `"gap": "small"` stay on brand and can be restyled later.

## Licence

MIT
