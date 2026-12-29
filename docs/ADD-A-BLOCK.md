# Add your first block

Three edits. The type check tells you if you forget one, and the dashboard form appears by itself.

This adds a `notice`: a line of text with a tone.

**1. Describe it** in `packages/blocks/schema.ts`, under `blocks`:

```ts
notice: {
  message: z.string().min(1).max(80),
  tone: z.enum(['calm', 'urgent']),
},
```

**2. Draw it** in `packages/blocks/blocks/Notice.tsx`:

```tsx
import { Text } from 'react-native';
import type { BlockProps } from '../host';
import { type } from '../theme';
import { useTheme } from '../ThemeContext';

export function Notice({ block }: BlockProps<'notice'>) {
  const theme = useTheme();
  const color = block.tone === 'urgent' ? theme.accent : theme.ink;
  return <Text style={[type.body, { color }]}>{block.message}</Text>;
}
```

**3. Connect them** in `packages/blocks/crumbs.ts`:

```ts
import { Notice } from './blocks/Notice';
// ...inside components<BlockHost>({ ... })
notice: Notice,
```

Run `npm run dashboard` and press **Notice** under "Add a block".

## Make the form nicer

Optional hints go in `.meta()`:

| Hint | Does |
|---|---|
| `label: 'Message'` | Names the field. Without it, the field's own name is used |
| `example: 'Closed on Monday'` | What a new block starts with |
| `names: { calm: 'Calm blue' }` | Words for the values of an enum |
| `choose: 'product'` or `'link'` | A list of the shop's products or links |
| `capitals: true` | Types in capitals |

The second argument of a check is the error people see: `.regex(/^[A-Z]+$/, 'Use capital letters')`.

The form knows text, dates, enums, lists of enums and objects. Anything else, such as a number, stops the dashboard with a message pointing at `readField` in `apps/dashboard/src/blockCatalog.ts`, where you can add it.

## When a block doesn't show up

In development the phone draws a red note where the block would have been, for example:

```
coupon "offer" at bottom[1]: code: Use 3 to 12 capital letters or numbers
```

The same words go to the console, along with the reason when a whole layout was refused.

## Phones that don't have it yet

They skip it and show the rest, so publishing a new block early is safe. Raise the schema's `version` only when older apps would misread a layout.
