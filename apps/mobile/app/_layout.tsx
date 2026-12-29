import {
  RethinkSans_500Medium,
  RethinkSans_700Bold,
  RethinkSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/rethink-sans';
import { fonts } from '@crumbs/blocks';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BagProvider } from '../src/bag/BagContext';
import { SplashOverlay } from '../src/components/SplashOverlay';
import { LayoutProvider, useCurrentLayout } from '../src/data/LayoutContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    [fonts.medium]: RethinkSans_500Medium,
    [fonts.bold]: RethinkSans_700Bold,
    [fonts.extraBold]: RethinkSans_800ExtraBold,
  });
  // A missing font isn't worth a stuck splash screen: carry on with the system font.
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <LayoutProvider>
      <BagProvider>
        <Screens />
      </BagProvider>
    </LayoutProvider>
  );
}

function Screens() {
  const { layout } = useCurrentLayout();
  return (
    <>
      <StatusBar style={layout.theme === 'everyday' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false }} />
      <SplashOverlay />
    </>
  );
}
