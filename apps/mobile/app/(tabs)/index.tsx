import { HomeView } from '@crumbs/blocks';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BagStrip } from '../../src/bag/BagStrip';
import { Header } from '../../src/components/Header';
import { host } from '../../src/data/host';
import { useCurrentLayout } from '../../src/data/LayoutContext';

const logBlockError = (blockId: string, error: Error) =>
  console.warn(`Block "${blockId}" failed to render`, error);

export default function HomeScreen() {
  const { layout, showNext } = useCurrentLayout();
  const insets = useSafeAreaInsets();
  return (
    <HomeView
      layout={layout}
      host={host}
      topInset={insets.top}
      header={<Header onTitleLongPress={showNext} />}
      middle={<BagStrip />}
      onBlockError={logBlockError}
    />
  );
}
