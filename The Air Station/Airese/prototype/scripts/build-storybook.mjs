/**
 * Builds the live components on the design system page: preview-dist/design-system/storybook.js,
 * from preview/storybook.tsx. Run by `npm run design-system`, from Snoraire/.
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = decodeURIComponent(new URL('..', import.meta.url).pathname);
const tmp = join(root, '.storybook-build');
const out = join(root, '../preview-dist/design-system');

rmSync(tmp, { recursive: true, force: true });
// --clear: Metro caches index.ts without noticing EXPO_PUBLIC_PREVIEW changed, which would build the wrong entry.
execSync(`npx expo export --clear --platform web --output-dir "${tmp}"`, {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, EXPO_PUBLIC_PREVIEW: 'storybook', NODE_ENV: 'production' },
});
const js = join(tmp, '_expo/static/js/web');
const bundle = readdirSync(js).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(js, f), 'utf8')).join('\n');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'storybook.js'), bundle);
rmSync(tmp, { recursive: true, force: true });
console.log(`Storybook written to preview-dist/design-system/storybook.js (${(bundle.length / 1024).toFixed(0)} KB)`);
