import { LayoutRenderer, type BlockHost } from '@crumbs/blocks';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../../src/components/Header';
import { productsById } from '../../src/data/bundled';
import { useCurrentLayout } from '../../src/data/LayoutContext';
import { openLink } from '../../src/navigation';

const host: BlockHost = {
  products: productsById,
  onNavigate: openLink,
  onCopyCode: async (code) => {
    try {
      return await Clipboard.setStringAsync(code);
    } catch (error) {
      console.warn('Copy failed', error);
      return false;
    }
  },
};

const logBlockError = (blockId: string, error: Error) =>
  console.warn(`Block "${blockId}" failed to render`, error);

export default function HomeScreen() {
  const { layout, showNext } = useCurrentLayout();
  const insets = useSafeAreaInsets();
  return (
    <LayoutRenderer
      layout={layout}
      host={host}
      topInset={insets.top}
      header={<Header onTitleLongPress={showNext} />}
      onBlockError={logBlockError}
    />
  );
}
