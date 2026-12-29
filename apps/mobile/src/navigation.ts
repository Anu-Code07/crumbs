import { router, type Href } from 'expo-router';

/** Layout links were already checked against the route allowlist by parseLayout. */
export const openLink = (href: string) => router.push(href as Href);

/** A deep link can open a screen with nothing behind it, so "back" may have nowhere to go. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Closes everything on top of Home, however deep we are. */
export const goBackToShop = () => router.dismissTo('/');
