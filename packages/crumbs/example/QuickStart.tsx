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
