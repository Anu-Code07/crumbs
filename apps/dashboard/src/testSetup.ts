// jsdom has no matchMedia. Reanimated asks it about Reduce Motion as soon as it loads.
window.matchMedia ??= (query) =>
  ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }) as unknown as MediaQueryList;
