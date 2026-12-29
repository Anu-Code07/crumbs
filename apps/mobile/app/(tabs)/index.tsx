import { HomeHeader, HomeView, type BlockFailure } from '@crumbs/blocks';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBag } from '../../src/bag/BagContext';
import { BagStrip } from '../../src/bag/BagStrip';
import { host } from '../../src/data/host';
import { useCurrentLayout } from '../../src/data/LayoutContext';

const logBlockError = ({ blockId, blockType, error }: BlockFailure) =>
  console.warn(`Block "${blockId}" (${blockType}) failed to render`, error);

export default function HomeScreen() {
  const { layout, setSettled, showNext } = useCurrentLayout();
  const { count } = useBag();
  const insets = useSafeAreaInsets();
  const atTop = useRef(true);

  useFocusEffect(
    useCallback(() => {
      setSettled(atTop.current);
      return () => setSettled(false);
    }, [setSettled]),
  );
  const onAtTopChange = useCallback(
    (value: boolean) => {
      atTop.current = value;
      setSettled(value);
    },
    [setSettled],
  );

  return (
    <HomeView
      layout={layout}
      host={host}
      topInset={insets.top}
      header={<HomeHeader bagCount={count} onTitleLongPress={showNext} />}
      middle={<BagStrip />}
      onAtTopChange={onAtTopChange}
      onBlockError={logBlockError}
    />
  );
}
