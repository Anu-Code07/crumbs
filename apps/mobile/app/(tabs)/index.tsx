import { HomeHeader, HomeView } from '@crumbs/blocks';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBag } from '../../src/bag/BagContext';
import { BagStrip } from '../../src/bag/BagStrip';
import { host } from '../../src/data/host';
import { useCurrentLayout } from '../../src/data/LayoutContext';

const logBlockError = (blockId: string, error: Error) =>
  console.warn(`Block "${blockId}" failed to render`, error);

export default function HomeScreen() {
  const { layout, showNext } = useCurrentLayout();
  const { count } = useBag();
  const insets = useSafeAreaInsets();
  return (
    <HomeView
      layout={layout}
      host={host}
      topInset={insets.top}
      header={<HomeHeader bagCount={count} onTitleLongPress={showNext} />}
      middle={<BagStrip />}
      onBlockError={logBlockError}
    />
  );
}
