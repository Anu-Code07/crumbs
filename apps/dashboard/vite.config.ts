import { fileURLToPath } from 'node:url';
import babel from '@rolldown/plugin-babel';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Files ending in .web win, the same rule Metro follows when it builds for the web.
const extensions = [
  '.web.tsx',
  '.web.ts',
  '.web.js',
  '.tsx',
  '.ts',
  '.mjs',
  '.js',
  '.jsx',
  '.json',
];

const shim = fileURLToPath(new URL('./react-native-shim.js', import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    // Reanimated's worklets need this step; Expo adds it for the app by itself.
    babel({ plugins: ['react-native-worklets/plugin'] }),
  ],
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: shim },
      // React Native no longer installs this package, but react-native-svg still asks for it.
      {
        find: '@react-native/assets-registry/registry',
        replacement: 'react-native-web/dist/modules/AssetRegistry',
      },
    ],
    extensions,
    // Tests would otherwise load the CommonJS builds, which skip the alias above.
    mainFields: ['browser', 'module', 'main'],
    dedupe: ['react', 'react-dom'],
  },
  define: { global: 'globalThis', __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production') },
  // The dev server prepares dependencies separately and needs the same rule.
  optimizeDeps: { rolldownOptions: { resolve: { extensions } } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/testSetup.ts',
    server: { deps: { inline: [/react-native/] } },
  },
});
