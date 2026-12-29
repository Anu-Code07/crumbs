// The monorepo runs the SDK from source. npm gets this compiled folder, with its own package.json.
import { execSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
execSync('tsc -p tsconfig.build.json', { stdio: 'inherit' });

const { name, version, peerDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
const entry = (file) => ({ types: `./${file}.d.ts`, default: `./${file}.js` });
const published = {
  name,
  version,
  description: 'Server-driven UI for React Native: mix your own components with slots the server fills.',
  keywords: ['react-native', 'server-driven-ui', 'sdui', 'expo', 'remote-config', 'slots'],
  license: 'MIT',
  main: './index.js',
  types: './index.d.ts',
  exports: { '.': entry('index'), './schema': entry('schema'), './package.json': './package.json' },
  sideEffects: false,
  peerDependencies,
  publishConfig: { access: 'public' },
};
writeFileSync('dist/package.json', `${JSON.stringify(published, null, 2)}\n`);
for (const file of ['README.md', 'LICENSE', 'demo.gif']) copyFileSync(file, `dist/${file}`);
