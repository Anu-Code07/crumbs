# Crumbs

Server-driven UI for React Native. Write your screen in React, and leave **slots** for the server to fill.

```tsx
<CrumbsProvider layout={layout} host={host}>
  <Header />                                       {/* your code */}
  <ServerSlot name="top" />                        {/* from the server */}
  <RecentOrders />                                 {/* your code */}
  <ServerSlot name="bottom" fallback={<Picks />} />
</CrumbsProvider>
```

## Install

```sh
npm install @anuraghq/crumbs zod react-native-reanimated react-native-worklets
```

In an Expo app, use `npx expo install react-native-reanimated react-native-worklets` so the versions match your SDK. Developed and tested with React Native 0.88, React 19.3 and Reanimated 4.7.

## Use

**1. Say what the server may send.** Each block is a Zod schema with an `id` and a `type`.

```tsx
// crumbs.tsx
import { createCrumbs, createParser } from '@anuraghq/crumbs';
import { Pressable, Text } from 'react-native';
import { z } from 'zod';

const blockSchema = z.discriminatedUnion('type', [
  z.object({ id: z.string(), type: z.literal('note'), text: z.string() }),
  z.object({ id: z.string(), type: z.literal('link'), label: z.string(), href: z.string() }),
]);

type Block = z.infer<typeof blockSchema>;
type Theme = 'light' | 'dark';
type Slot = 'top' | 'bottom';
type Host = { open(href: string): void };

const parse = createParser<Block, Theme, Slot>({
  version: 1,
  themes: ['light', 'dark'],
  slots: ['top', 'bottom'],
  blockSchema,
  blockTypes: ['note', 'link'],
});

// 2. Give every block type a component. Leaving one out is a type error.
export const { CrumbsProvider, ServerSlot, pickLayout } = createCrumbs<Block, Theme, Slot, Host>({
  parse,
  gap: 16,
  blocks: {
    note: { Component: ({ block }) => <Text>{block.text}</Text> },
    link: {
      Component: ({ block, host }) => (
        <Pressable onPress={() => host.open(block.href)}>
          <Text>{block.label}</Text>
        </Pressable>
      ),
    },
  },
});
```

**3. Pick the best layout you have, and render.** Crumbs doesn't fetch: bring your own API.

```tsx
const picked = pickLayout([fromServer, fromCache, bundledWithTheApp], host);
```

A layout is plain JSON:

```json
{
  "schemaVersion": 1,
  "theme": "light",
  "slots": {
    "top": [{ "id": "hello", "type": "note", "text": "Baked this morning" }],
    "bottom": []
  }
}
```

## What it protects you from

| The server sends | What happens |
|---|---|
| A block type this app doesn't know | Skipped and reported; the rest shows |
| A block with bad or missing fields | Skipped and reported |
| More broken blocks than good ones | The whole layout is refused, so `pickLayout` tries the next |
| A layout for a newer app (`schemaVersion`) | Refused, so `pickLayout` tries the next |
| A block that crashes while rendering | Only that block disappears; `onBlockError` tells you |
| Nothing visible for a slot | The slot shows its `fallback` |

`pickLayout` returns `{ layout, skipped }`, or `null` when nothing works. Each `skipped` entry has the slot, position, id and reason.

## API

- **`createParser(config)`** returns `parse(json)`. It uses no React, so import it from `@anuraghq/crumbs/parser` to check layouts on a server too.
- **`createCrumbs({ parse, blocks, gap })`** returns `CrumbsProvider`, `ServerSlot` and `pickLayout`, typed to your blocks, slots and themes.
- **`blocks[type].isVisible(block, host)`** is optional. Return `false` when a block would draw nothing.
- **`host`** is whatever your blocks need from the app: data, navigation, callbacks.

New blocks fade in and moved blocks glide, unless the phone has Reduce Motion on.

## Licence

MIT
