import { HomeHeader, HomeView, type BlockFailure, type BlockHost } from '@crumbs/blocks';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBag } from '../../src/bag/BagContext';
import { BagStrip } from '../../src/bag/BagStrip';
import { host } from '../../src/data/host';
import { useCurrentLayout } from '../../src/data/LayoutContext';

const logBlockError = ({ blockId, blockType, error }: BlockFailure) =>
  console.warn(`Block "${blockId}" (${blockType}) failed to render`, error);

export default function HomeScreen() {
  const { layout, skipped, setSettled, track, showNext } = useCurrentLayout();
  const { count } = useBag();
  const insets = useSafeAreaInsets();
  const atTop = useRef(true);

  useFocusEffect(
    useCallback(() => {
      setSettled(atTop.current);
      return () => setSettled(false);
    }, [setSettled]),
  );
  // Runs again when another version appears, so each one gets its own view.
  useFocusEffect(useCallback(() => track('view'), [track]));

  const trackedHost = useMemo<BlockHost>(
    () => ({
      ...host,
      onNavigate: (href, blockId) => {
        track('tap', blockId);
        host.onNavigate(href, blockId);
      },
      onCopyCode: (code, blockId) => {
        track('tap', blockId);
        return host.onCopyCode(code, blockId);
      },
    }),
    [track],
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
      host={trackedHost}
      topInset={insets.top}
      header={<HomeHeader bagCount={count} onTitleLongPress={showNext} />}
      middle={<BagStrip />}
      onAtTopChange={onAtTopChange}
      onBlockError={logBlockError}
      skipped={skipped}
      showProblems={__DEV__}
    />
  );
}
